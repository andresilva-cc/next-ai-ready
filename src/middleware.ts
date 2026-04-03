import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAICrawler } from './ua-list';
import { INTERNAL_HEADER, DEFAULT_HANDLER_PATH, PATH_HEADER } from './constants';
import type { MiddlewareConfig } from './types';

export function createMiddleware(config?: MiddlewareConfig) {
  const handlerPath = config?.handlerPath ?? DEFAULT_HANDLER_PATH;
  const additionalUAs = config?.additionalUAs ?? [];

  return function middleware(request: NextRequest): NextResponse {
    const { pathname } = request.nextUrl;

    if (request.headers.get(INTERNAL_HEADER) === 'true') {
      return NextResponse.next();
    }

    if (pathname.endsWith('.md')) {
      const strippedPath = pathname.slice(0, -3);
      const rewriteUrl = new URL(
        `${handlerPath}${strippedPath}`,
        request.nextUrl.origin,
      );
      const headers = new Headers(request.headers);
      headers.set(PATH_HEADER, strippedPath);
      return NextResponse.rewrite(rewriteUrl, { request: { headers } });
    }

    if (pathname === '/llms.txt') {
      const rewriteUrl = new URL(`${handlerPath}/__llms`, request.nextUrl.origin);
      const headers = new Headers(request.headers);
      headers.set(PATH_HEADER, '/__llms');
      return NextResponse.rewrite(rewriteUrl, { request: { headers } });
    }

    if (pathname === '/llms-full.txt') {
      const rewriteUrl = new URL(`${handlerPath}/__llms-full`, request.nextUrl.origin);
      const headers = new Headers(request.headers);
      headers.set(PATH_HEADER, '/__llms-full');
      return NextResponse.rewrite(rewriteUrl, { request: { headers } });
    }

    const ua = request.headers.get('user-agent');
    const isKnownCrawler = isAICrawler(ua);
    const isAdditionalCrawler =
      ua !== null && additionalUAs.some((pattern) => pattern.test(ua));

    if (isKnownCrawler || isAdditionalCrawler) {
      const rewriteUrl = new URL(
        `${handlerPath}${pathname}`,
        request.nextUrl.origin,
      );
      const headers = new Headers(request.headers);
      headers.set(PATH_HEADER, pathname);
      return NextResponse.rewrite(rewriteUrl, { request: { headers } });
    }

    const accept = request.headers.get('accept') ?? '';
    if (accept.includes('text/markdown')) {
      const rewriteUrl = new URL(
        `${handlerPath}${pathname}`,
        request.nextUrl.origin,
      );
      const headers = new Headers(request.headers);
      headers.set(PATH_HEADER, pathname);
      return NextResponse.rewrite(rewriteUrl, { request: { headers } });
    }

    return NextResponse.next();
  };
}
