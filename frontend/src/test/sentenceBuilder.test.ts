import { describe, expect, it } from 'vitest';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';

describe('sentenceBuilder', () => {
  it('constructs natural spoken output from ISL tokens', () => {
    const res = buildSentenceFromTokens(['I', 'WATER', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.translations.te).toContain('నీళ్ళు');
    expect(res.translations.hi).toContain('पानी');
    expect(res.tokens).toEqual(['I', 'WATER', 'WANT']);
  });

  it('handles ISL Topic-Comment syntax', () => {
    const res = buildSentenceFromTokens(['WATER', 'I', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.ruleApplied).toContain('Topic-Comment');
  });

  it('handles WH-final ISL questions', () => {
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

  it('joins consecutive ISL A-Z fingerspelled letters into a word', () => {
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

  it('incorporates facial expression, head movement, and body posture into sentence grammar', () => {
    const q = buildSentenceFromTokens(['I', 'WATER', 'WANT'], {
      expression: 'question',
      isQuestion: true,
    });
    expect(q.suggestedSentence).toBe('Do I want some water?');
    expect(q.ruleApplied).toContain('Question Brows');

    const neg = buildSentenceFromTokens(['I', 'WATER', 'WANT'], {
      headMovement: 'shaking',
      isNegated: true,
    });
    expect(neg.suggestedSentence).toBe('I do not want some water.');
    expect(neg.ruleApplied).toContain('Head Shake: Negation');

    const urgent = buildSentenceFromTokens(['I', 'TIRED'], {
      expression: 'concern',
      bodyPosture: 'slumped',
      isUrgent: true,
    });
    expect(urgent.suggestedSentence).toBe('I am tired!');
    expect(urgent.ruleApplied).toContain('Posture: Slumped');
  });
});
