import type { LlmsConfig } from './types';

export function generateLlmsTxt(config: LlmsConfig): string {
  const lines: string[] = [];

  if (config.siteTitle) {
    lines.push(`# ${config.siteTitle}`);
    lines.push('');
  }

  if (config.siteDescription) {
    lines.push(`> ${config.siteDescription}`);
    lines.push('');
  }

  lines.push('## Pages');
  lines.push('');

  for (const page of config.pages) {
    const link = `[${page.title}](${page.path}.md)`;
    if (page.description) {
      lines.push(`- ${link}: ${page.description}`);
    } else {
      lines.push(`- ${link}`);
    }
  }

  return lines.join('\n');
}

export async function generateLlmsFullTxt(
  config: LlmsConfig,
  fetchPage: (path: string) => Promise<string>,
): Promise<string> {
  const sections: string[] = [];

  for (const page of config.pages) {
    let content: string;
    try {
      content = await fetchPage(page.path);
    } catch {
      content = '> Error: could not fetch this page';
    }

    sections.push(`## ${page.title}\n\n${content}`);
  }

  return sections.join('\n\n---\n\n');
}
