export const AI_CRAWLER_PATTERNS: RegExp[] = [
  /GPTBot/i,
  /ChatGPT-User/i,
  /OAI-SearchBot/i,
  /PerplexityBot/i,
  /ClaudeBot/i,
  /Claude-Web/i,
  /Applebot-Extended/i,
  /GoogleOther/i,
  /Google-Extended/i,
  /cohere-ai/i,
  /Bytespider/i,
  /CCBot/i,
  /anthropic-ai/i,
  /Meta-ExternalAgent/i,
  /Amazonbot/i,
];

export function isAICrawler(userAgent: string | null): boolean {
  if (userAgent === null) return false;
  return AI_CRAWLER_PATTERNS.some((pattern) => pattern.test(userAgent));
}
