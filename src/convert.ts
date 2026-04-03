import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import { stripForAI } from './strip';
import type { ConvertOptions } from './types';

function resolveUrl(href: string, baseUrl: string): string {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return href;
  }
}

export function convertToMarkdown(html: string, options?: ConvertOptions): string {
  const stripped = stripForAI(html);

  const td = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    linkStyle: 'inlined',
  });

  td.use(gfm);

  if (options?.baseUrl) {
    const baseUrl = options.baseUrl;

    td.addRule('resolveLinks', {
      filter: 'a',
      replacement(content, node) {
        const href = (node as HTMLAnchorElement).getAttribute('href') ?? '';
        const resolved = resolveUrl(href, baseUrl);
        const title = (node as HTMLAnchorElement).getAttribute('title');
        if (title) {
          return `[${content}](${resolved} "${title}")`;
        }
        return `[${content}](${resolved})`;
      },
    });

    td.addRule('resolveImages', {
      filter: 'img',
      replacement(_content, node) {
        const src = (node as HTMLImageElement).getAttribute('src') ?? '';
        const alt = (node as HTMLImageElement).getAttribute('alt') ?? '';
        const resolved = resolveUrl(src, baseUrl);
        return `![${alt}](${resolved})`;
      },
    });
  }

  return td.turndown(stripped);
}
