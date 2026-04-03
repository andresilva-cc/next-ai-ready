import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/dist/server/web/spec-extension/request';
import { createMiddleware } from '../middleware';
import { PATH_HEADER } from '../constants';

function makeRequest(
  path: string,
  options: {
    headers?: Record<string, string>;
    ua?: string;
  } = {},
) {
  const headers: Record<string, string> = { ...options.headers };
  if (options.ua) {
    headers['user-agent'] = options.ua;
  }
  return new NextRequest(`http://localhost${path}`, { headers });
}

// Next.js encodes forwarded request headers as x-middleware-request-{header-name}
const FORWARDED_PATH_HEADER = `x-middleware-request-${PATH_HEADER}`;

describe('createMiddleware', () => {
  it('returns a function', () => {
    const middleware = createMiddleware();
    expect(typeof middleware).toBe('function');
  });

  it('passes through when x-ai-ready-internal header is present (regardless of UA)', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', {
      headers: { 'x-ai-ready-internal': 'true' },
      ua: 'GPTBot/1.0',
    });
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expect(res.status).toBe(200);
  });

  it('rewrites /about.md to /ai-ready/about', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about.md');
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/about');
    expect(rewrite).not.toContain('.md');
  });

  it('sets x-ai-ready-path to /about for /about.md', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about.md');
    const res = await middleware(req);
    expect(res.headers.get(FORWARDED_PATH_HEADER)).toBe('/about');
  });

  it('rewrites /blog/post.md to /ai-ready/blog/post', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/blog/post.md');
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/blog/post');
  });

  it('sets x-ai-ready-path to /blog/post for /blog/post.md', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/blog/post.md');
    const res = await middleware(req);
    expect(res.headers.get(FORWARDED_PATH_HEADER)).toBe('/blog/post');
  });

  it('rewrites /llms.txt to /ai-ready/__llms', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/llms.txt');
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/__llms');
    expect(rewrite).not.toContain('__llms-full');
  });

  it('sets x-ai-ready-path to /__llms for /llms.txt', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/llms.txt');
    const res = await middleware(req);
    expect(res.headers.get(FORWARDED_PATH_HEADER)).toBe('/__llms');
  });

  it('rewrites /llms-full.txt to /ai-ready/__llms-full', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/llms-full.txt');
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/__llms-full');
  });

  it('sets x-ai-ready-path to /__llms-full for /llms-full.txt', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/llms-full.txt');
    const res = await middleware(req);
    expect(res.headers.get(FORWARDED_PATH_HEADER)).toBe('/__llms-full');
  });

  it('rewrites AI crawler UA (GPTBot) to /ai-ready/about', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', { ua: 'GPTBot/1.0' });
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/about');
  });

  it('sets x-ai-ready-path to /about for GPTBot request on /about', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', { ua: 'GPTBot/1.0' });
    const res = await middleware(req);
    expect(res.headers.get(FORWARDED_PATH_HEADER)).toBe('/about');
  });

  it('rewrites Accept: text/markdown to /ai-ready/about', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', {
      headers: { accept: 'text/markdown' },
    });
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/about');
  });

  it('sets x-ai-ready-path to /about for Accept: text/markdown on /about', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', {
      headers: { accept: 'text/markdown' },
    });
    const res = await middleware(req);
    expect(res.headers.get(FORWARDED_PATH_HEADER)).toBe('/about');
  });

  it('passes through normal Chrome request', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', {
      ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('checks additionalUAs from config', async () => {
    const middleware = createMiddleware({ additionalUAs: [/MyCustomBot/i] });
    const req = makeRequest('/about', { ua: 'MyCustomBot/1.0' });
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/ai-ready/about');
  });

  it('uses custom handlerPath from config', async () => {
    const middleware = createMiddleware({ handlerPath: '/custom-handler' });
    const req = makeRequest('/about', { ua: 'GPTBot/1.0' });
    const res = await middleware(req);
    const rewrite = res.headers.get('x-middleware-rewrite');
    expect(rewrite).toContain('/custom-handler/about');
  });
});
