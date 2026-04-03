import { describe, it, expect } from 'vitest';
import { AI_CRAWLER_PATTERNS, isAICrawler } from '../ua-list';

describe('AI_CRAWLER_PATTERNS', () => {
  it('exports exactly 15 patterns', () => {
    expect(AI_CRAWLER_PATTERNS).toHaveLength(15);
  });

  it('all patterns have the case-insensitive flag', () => {
    for (const pattern of AI_CRAWLER_PATTERNS) {
      expect(pattern.flags).toContain('i');
    }
  });
});

describe('isAICrawler', () => {
  it('returns true for GPTBot/1.0', () => {
    expect(isAICrawler('GPTBot/1.0')).toBe(true);
  });

  it('returns true for ChatGPT-User/1.0', () => {
    expect(isAICrawler('ChatGPT-User/1.0')).toBe(true);
  });

  it('returns true for OAI-SearchBot/1.0', () => {
    expect(isAICrawler('OAI-SearchBot/1.0')).toBe(true);
  });

  it('returns true for PerplexityBot/1.0', () => {
    expect(isAICrawler('PerplexityBot/1.0')).toBe(true);
  });

  it('returns true for ClaudeBot/0.1', () => {
    expect(isAICrawler('ClaudeBot/0.1')).toBe(true);
  });

  it('returns true for Claude-Web/1.0', () => {
    expect(isAICrawler('Claude-Web/1.0')).toBe(true);
  });

  it('returns true for Applebot-Extended/0.1', () => {
    expect(isAICrawler('Applebot-Extended/0.1')).toBe(true);
  });

  it('returns true for GoogleOther', () => {
    expect(isAICrawler('GoogleOther')).toBe(true);
  });

  it('returns true for Google-Extended', () => {
    expect(isAICrawler('Google-Extended')).toBe(true);
  });

  it('returns true for cohere-ai/1.0', () => {
    expect(isAICrawler('cohere-ai/1.0')).toBe(true);
  });

  it('returns true for Bytespider/1.0', () => {
    expect(isAICrawler('Bytespider/1.0')).toBe(true);
  });

  it('returns true for CCBot/2.0', () => {
    expect(isAICrawler('CCBot/2.0')).toBe(true);
  });

  it('returns true for anthropic-ai/1.0', () => {
    expect(isAICrawler('anthropic-ai/1.0')).toBe(true);
  });

  it('returns true for Meta-ExternalAgent/1.0', () => {
    expect(isAICrawler('Meta-ExternalAgent/1.0')).toBe(true);
  });

  it('returns true for Amazonbot/0.1', () => {
    expect(isAICrawler('Amazonbot/0.1')).toBe(true);
  });

  it('returns false for Chrome UA', () => {
    expect(
      isAICrawler(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      ),
    ).toBe(false);
  });

  it('returns false for curl', () => {
    expect(isAICrawler('curl/8.4.0')).toBe(false);
  });

  it('returns false for null', () => {
    expect(isAICrawler(null)).toBe(false);
  });

  it('matching is case-insensitive', () => {
    expect(isAICrawler('gptbot/1.0')).toBe(true);
    expect(isAICrawler('CLAUDEBOT/0.1')).toBe(true);
  });
});
