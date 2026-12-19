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

  it('uses browser MyMemory neural fallback when backend is unavailable and preserves ASCII English', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/translate')) {
        throw new Error('Backend offline');
      }
      return new Response(
        JSON.stringify({
          responseData: { translatedText: 'mujhe doctor ke paas jana hai' },
          matches: [
            { translation: 'mujhe doctor ke paas jana hai', 'created-by': 'MateCat' },
            { translation: 'I have to go to the doctor now.', 'created-by': 'MT!', model: 'neural' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    try {
      const hiOnline = await translateSpeechOrTextToIsl(
        'मुझे अभी डॉक्टर के पास जाना है',
        'hi',
        { isOnline: true, apiBaseUrl: 'http://localhost:8000' }
      );
      expect(hiOnline.sourceLanguage).toBe('hi');
      expect(hiOnline.englishText).toBe('I have to go to the doctor now.');
      expect(hiOnline.reverse.islGlossSequence).toEqual(['I', 'GO', 'DOCTOR', 'TODAY']);

      // Pure English speech should not be sent for Telugu translation even if TE pill is selected
      const asciiEnglish = await translateSpeechOrTextToIsl('I need water', 'te', {
        isOnline: true,
        apiBaseUrl: 'http://localhost:8000',
      });
      expect(asciiEnglish.sourceLanguage).toBe('en');
      expect(asciiEnglish.englishText).toBe('I need water');
      expect(asciiEnglish.reverse.islGlossSequence).toEqual(['I', 'NEED', 'WATER']);

      // Phonetic Telugu/Hindi like "ela vunnavu" should auto-translate to English & ISL signs even in default EN mode
      const phoneticTe = await translateSpeechOrTextToIsl('ela vunnavu', 'en', {
        isOnline: false,
      });
      expect(phoneticTe.sourceLanguage).toBe('te');
      expect(phoneticTe.wasTranslatedToEnglish).toBe(true);
      expect(phoneticTe.englishText).toBe('How are you?');
      expect(phoneticTe.reverse.islGlossSequence).toEqual(['YOU', 'HOW']);

      const nativeTeInformal = await translateSpeechOrTextToIsl('ఎలా ఉన్నావు', 'te', {
        isOnline: false,
      });
      expect(nativeTeInformal.englishText).toBe('How are you?');
      expect(nativeTeInformal.reverse.islGlossSequence).toEqual(['YOU', 'HOW']);

      const phoneticHi = await translateSpeechOrTextToIsl('aap kaise ho', 'en', {
        isOnline: false,
      });
      expect(phoneticHi.sourceLanguage).toBe('hi');
      expect(phoneticHi.englishText).toBe('How are you?');
      expect(phoneticHi.reverse.islGlossSequence).toEqual(['YOU', 'HOW']);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
