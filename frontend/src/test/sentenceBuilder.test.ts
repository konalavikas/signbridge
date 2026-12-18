import { describe, expect, it } from 'vitest';
import {
  buildSentenceFromTokens,
  refineSentenceLocally,
  refineSentenceWithBackend,
} from '../services/sentenceBuilder';

describe('sentenceBuilder', () => {
  it('constructs natural spoken output from ASL tokens', () => {
    const res = buildSentenceFromTokens(['I', 'WATER', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.translations.te).toContain('నీళ్ళు');
    expect(res.translations.hi).toContain('पानी');
    expect(res.tokens).toEqual(['I', 'WATER', 'WANT']);
  });

  it('handles ASL Topic-Comment syntax', () => {
    const res = buildSentenceFromTokens(['WATER', 'I', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.ruleApplied).toContain('Topic-Comment');
  });

  it('handles WH-final ASL questions', () => {
    const res = buildSentenceFromTokens(['BATHROOM', 'WHERE']);
    expect(res.suggestedSentence).toBe('Where is the bathroom?');
  });

  it('handles empty token list safely', () => {
    const res = buildSentenceFromTokens([]);
    expect(res.suggestedSentence).toBe('');
    expect(res.tokens).toEqual([]);
  });

  it('constructs I know sentence from I + KNOW tokens', () => {
    const res = buildSentenceFromTokens(['I', 'KNOW']);
    expect(res.suggestedSentence).toBe('I know.');
    expect(res.translations.te).toBe('నాకు తెలుసు.');
    expect(res.translations.hi).toBe('मुझे पता है।');
  });

  it('strips slash labels and number prefixes in fallback composition', () => {
    const res = buildSentenceFromTokens(['YES', 'I', 'KNOW']);
    expect(res.suggestedSentence).toBe('Yes I know.');
  });

  it('joins consecutive one-handed ASL A-Z fingerspelled letters into a word', () => {
    const res = buildSentenceFromTokens(['H', 'E', 'L', 'P']);
    expect(res.suggestedSentence).toBe('Help.');
  });

  it('constructs everyday conversational greetings and WH-questions cleanly', () => {
    const howDoing = buildSentenceFromTokens(['YOU', 'DO', 'HOW']);
    expect(howDoing.suggestedSentence).toBe('How are you doing?');
    expect(howDoing.translations.te).toContain('ఎలా');
    expect(howDoing.translations.hi).toContain('कैसे');

    const morning = buildSentenceFromTokens(['GOOD', 'MORNING']);
    expect(morning.suggestedSentence).toBe('Good morning!');
  });

  it('refines grammar locally when offline or backend is unreachable', async () => {
    expect(refineSentenceLocally(['I', 'I', 'WATER', 'WANT'], 'i want water')).toBe(
      'I want some water.'
    );
    const res = await refineSentenceWithBackend(
      ['YOU', 'DO', 'HOW'],
      'you do how',
      'http://127.0.0.1:59999'
    );
    expect(res.refinedSentence).toBe('How are you doing?');
    expect(res.note).not.toContain('Offline or backend unreachable');
  });
});
