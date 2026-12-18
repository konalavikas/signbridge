import { describe, expect, it } from 'vitest';
import { translateTextToIsl } from '../services/reverseTranslator';

describe('reverseTranslator', () => {
  it('maps English input to ISL glosses and places WH-words at the end', () => {
    const res = translateTextToIsl('Where is the bathroom');
    expect(res.islGlossSequence).toEqual(['BATHROOM', 'WHERE']);
    expect(res.unsupportedTokens).toEqual([]);
  });

  it('reports unsupported words honestly instead of fabricating signs', () => {
    const res = translateTextToIsl('Hello astronaut');
    expect(res.islGlossSequence).toEqual(['HELLO']);
    expect(res.unsupportedTokens).toEqual(['astronaut']);
  });

  it('translates everyday conversational phrases including are, you, doing cleanly', () => {
    const howDoing = translateTextToIsl('How are you doing?');
    expect(howDoing.islGlossSequence).toEqual(['YOU', 'DO', 'HOW']);
    expect(howDoing.unsupportedTokens).toEqual([]);

    const whatDoing = translateTextToIsl('What are you doing?');
    expect(whatDoing.islGlossSequence).toEqual(['YOU', 'DO', 'WHAT']);
    expect(whatDoing.unsupportedTokens).toEqual([]);

    const fineReply = translateTextToIsl("I'm fine, thank you!");
    expect(fineReply.islGlossSequence).toEqual(['I', 'FINE', 'THANK_YOU']);
    expect(fineReply.unsupportedTokens).toEqual([]);

    const everydayMix = translateTextToIsl('Good morning teacher, tea or water please, wait here');
    expect(everydayMix.islGlossSequence).toEqual([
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
    const res = translateTextToIsl('Please bring pen, paper, tables, chair, bag, and bottle');
    expect(res.islGlossSequence).toEqual(['PLEASE', 'PEN', 'PAPER', 'TABLE', 'CHAIR', 'BAG', 'BOTTLE']);
    expect(res.unsupportedTokens).toEqual(['bring']);

    const clean = translateTextToIsl('I need a pen, paper, tables, chair, and water bottle please');
    expect(clean.islGlossSequence).toEqual([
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

  it('translates sentences from the 100 ISL Signs Words & Sentences guide cleanly', () => {
    const welcome = translateTextToIsl('You are welcome.');
    expect(welcome.islGlossSequence).toEqual(['YOU', 'WELCOME']);
    expect(welcome.unsupportedTokens).toEqual([]);

    const sit = translateTextToIsl('Please sit down.');
    expect(sit.islGlossSequence).toEqual(['PLEASE', 'SIT']);
    expect(sit.unsupportedTokens).toEqual([]);

    const hungry = translateTextToIsl('I am hungry.');
    expect(hungry.islGlossSequence).toEqual(['I', 'HUNGRY']);
    expect(hungry.unsupportedTokens).toEqual([]);

    const worry = translateTextToIsl("Don't worry.");
    expect(worry.islGlossSequence).toEqual(['NO', 'WORRY']);
    expect(worry.unsupportedTokens).toEqual([]);

    const niceDay = translateTextToIsl('Have a nice day.');
    expect(niceDay.islGlossSequence).toEqual(['NICE', 'DAY']);
    expect(niceDay.unsupportedTokens).toEqual([]);
  });
});
