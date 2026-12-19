import { describe, expect, it } from 'vitest';
import {
  translateSpeechOrTextToIsl,
  translateTextToIsl,
  translateToEnglishOffline,
} from '../services/reverseTranslator';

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

  it('translates Telugu and Hindi sentences to English first and then converts to ISL signs', async () => {
    const teOffline = translateToEnglishOffline('నాకు నీళ్ళు కావాలి', 'te');
    expect(teOffline.translated).toBe(true);
    expect(teOffline.englishText).toBe('I want some water.');

    const hiOffline = translateToEnglishOffline('मुझे मदद चाहिए', 'hi');
    expect(hiOffline.translated).toBe(true);
    expect(hiOffline.englishText).toBe('I need help.');

    const teFull = await translateSpeechOrTextToIsl('నాకు డాక్టర్ కావాలి', 'te', {
      isOnline: false,
    });
    expect(teFull.sourceLanguage).toBe('te');
    expect(teFull.wasTranslatedToEnglish).toBe(true);
    expect(teFull.englishText).toBe('I need a doctor.');
    expect(teFull.reverse.islGlossSequence).toEqual(['I', 'NEED', 'DOCTOR']);

    const hiFull = await translateSpeechOrTextToIsl('आप कैसे हैं?', 'hi', {
      isOnline: false,
    });
    expect(hiFull.sourceLanguage).toBe('hi');
    expect(hiFull.wasTranslatedToEnglish).toBe(true);
    expect(hiFull.englishText).toBe('How are you?');
    expect(hiFull.reverse.islGlossSequence).toEqual(['YOU', 'HOW']);

    const teDirect = translateTextToIsl('దయచేసి నీళ్ళు ఇవ్వండి');
    expect(teDirect.islGlossSequence).toContain('WATER');
  });
});
