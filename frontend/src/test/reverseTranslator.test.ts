import { describe, expect, it } from 'vitest';
import { translateTextToAsl } from '../services/reverseTranslator';

describe('reverseTranslator', () => {
  it('maps English input to ASL glosses and places WH-words at the end', () => {
    const res = translateTextToAsl('Where is the bathroom');
    expect(res.aslGlossSequence).toEqual(['BATHROOM', 'WHERE']);
    expect(res.unsupportedTokens).toEqual([]);
  });

  it('reports unsupported words honestly instead of fabricating signs', () => {
    const res = translateTextToAsl('Hello astronaut');
    expect(res.aslGlossSequence).toEqual(['HELLO']);
    expect(res.unsupportedTokens).toEqual(['astronaut']);
  });

  it('translates everyday conversational phrases including are, you, doing cleanly', () => {
    const howDoing = translateTextToAsl('How are you doing?');
    expect(howDoing.aslGlossSequence).toEqual(['YOU', 'DO', 'HOW']);
    expect(howDoing.unsupportedTokens).toEqual([]);

    const whatDoing = translateTextToAsl('What are you doing?');
    expect(whatDoing.aslGlossSequence).toEqual(['YOU', 'DO', 'WHAT']);
    expect(whatDoing.unsupportedTokens).toEqual([]);

    const fineReply = translateTextToAsl("I'm fine, thank you!");
    expect(fineReply.aslGlossSequence).toEqual(['I', 'FINE', 'THANK_YOU']);
    expect(fineReply.unsupportedTokens).toEqual([]);

    const everydayMix = translateTextToAsl('Good morning teacher, tea or water please, wait here');
    expect(everydayMix.aslGlossSequence).toEqual([
      'GOOD',
      'MORNING',
      'TEACHER',
      'TEA',
      'WATER',
      'PLEASE',
      'WAIT',
      'HERE',
    ]);
    expect(everydayMix.unsupportedTokens).toEqual([]);
  });

  it('translates daily @ISLRTC object vocabulary across pen, tables, chair, bag, and phone', () => {
    const res = translateTextToAsl('Please bring pen, paper, tables, chair, bag, and bottle');
    expect(res.aslGlossSequence).toEqual(['PLEASE', 'PEN', 'PAPER', 'TABLE', 'CHAIR', 'BAG', 'BOTTLE']);
    expect(res.unsupportedTokens).toEqual(['bring']);

    const clean = translateTextToAsl('I need a pen, paper, tables, chair, and water bottle please');
    expect(clean.aslGlossSequence).toEqual([
      'I',
      'NEED',
      'PEN',
      'PAPER',
      'TABLE',
      'CHAIR',
      'WATER',
      'BOTTLE',
      'PLEASE',
    ]);
    expect(clean.unsupportedTokens).toEqual([]);
    expect(clean.matchedSigns.find((s) => s.gloss === 'PEN')?.youtubeVideoId).toBe('yk1x10hOd1M');
    expect(clean.matchedSigns.find((s) => s.gloss === 'TABLE')?.youtubeVideoId).toBe('YQflbkaOx2g');
  });
});
