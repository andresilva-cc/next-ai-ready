import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  INTERNAL_HEADER,
  INTERNAL_UA,
  MARKDOWN_CONTENT_TYPE,
  PLAIN_TEXT_CONTENT_TYPE,
  PATH_HEADER,
} from './constants';
import { convertToMarkdown } from './convert';
import { generateLlmsTxt, generateLlmsFullTxt } from './llms';
import type { HandlerConfig, LlmsConfig } from './types';

function getBaseUrl(req: NextRequest, config?: HandlerConfig): string {
  if (config?.baseUrl) {
    return config.baseUrl;
  }

  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl) {
    return `https://${vercelUrl}`;
  }

  const host = req.headers.get('host') ?? 'localhost';
  const rawProto = req.headers.get('x-forwarded-proto') ?? 'https';
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
  return `${proto}://${host}`;
}

export function createHandler(config?: HandlerConfig, handlerPath?: string) {
  return async function handler(req: NextRequest): Promise<NextResponse> {
    const subPath = req.headers.get(PATH_HEADER);
    if (!subPath) {
      return new NextResponse('Bad Request', { status: 400 });
    }

    // SSRF prevention
    if (!subPath.startsWith('/') || subPath.includes('://')) {
      return new NextResponse('Bad Request', { status: 400 });
    }

    // llms.txt
    if (subPath === '/__llms') {
      const llmsConfig: LlmsConfig = {
        pages: config?.pages ?? [],
        siteTitle: config?.siteTitle,
        siteDescription: config?.siteDescription,
      };
      const text = generateLlmsTxt(llmsConfig);
      return new NextResponse(text, {
        status: 200,
        headers: { 'content-type': PLAIN_TEXT_CONTENT_TYPE },
      });
    }

    // llms-full.txt
    if (subPath === '/__llms-full') {
      const baseUrl = getBaseUrl(req, config);
      const llmsConfig: LlmsConfig = {
        pages: config?.pages ?? [],
        siteTitle: config?.siteTitle,
        siteDescription: config?.siteDescription,
      };
      const text = await generateLlmsFullTxt(llmsConfig, async (path) => {
        const url = `${baseUrl}${path}`;
        const resp = await fetch(url, {
          headers: {
            [INTERNAL_HEADER]: 'true',
            'user-agent': INTERNAL_UA,
          },
        });
        const html = await resp.text();
        return convertToMarkdown(html, { baseUrl });
      });
      return new NextResponse(text, {
        status: 200,
        headers: { 'content-type': PLAIN_TEXT_CONTENT_TYPE },
      });
    }

    // Normal page conversion
    const baseUrl = getBaseUrl(req, config);
    const fetchUrl = new URL(subPath, baseUrl);

    if (fetchUrl.origin !== new URL(baseUrl).origin) {
      return new NextResponse('Bad Request', { status: 400 });
    }

    let upstream: Response;
    try {
      upstream = await fetch(fetchUrl.toString(), {
        headers: {
          [INTERNAL_HEADER]: 'true',
          'user-agent': INTERNAL_UA,
        },
      });
    } catch {
      return new NextResponse('Bad Gateway', { status: 502 });
    }

    if (upstream.status !== 200) {
      return new NextResponse(null, { status: upstream.status });
    }

    const html = await upstream.text();
    const markdown = convertToMarkdown(html, { baseUrl });

    return new NextResponse(markdown, {
      status: 200,
      headers: { 'content-type': MARKDOWN_CONTENT_TYPE },
    });
  };
}
