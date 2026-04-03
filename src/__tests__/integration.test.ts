import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { NextRequest } from 'next/dist/server/web/spec-extension/request';
import { createMiddleware } from '../middleware';
import { createHandler } from '../handler';
import { generateLlmsTxt } from '../llms';
import { INTERNAL_HEADER, PATH_HEADER } from '../constants';

const SAMPLE_HTML = readFileSync(
  join(__dirname, 'fixtures/sample-page.html'),
  'utf-8',
);

const BASE_URL = 'http://localhost:3000';
const HANDLER_PATH = '/ai-ready';

function makeRequest(
  path: string,
  options: { headers?: Record<string, string>; ua?: string } = {},
) {
  const headers: Record<string, string> = { host: 'localhost:3000', ...options.headers };
  if (options.ua) headers['user-agent'] = options.ua;
  return new NextRequest(`${BASE_URL}${path}`, { headers });
}

function makeHandlerRequest(subpath: string, options: { headers?: Record<string, string> } = {}) {
  return makeRequest(`${HANDLER_PATH}${subpath}`, {
    headers: { [PATH_HEADER]: subpath, ...options.headers },
  });
}

describe('Integration: AI crawler pipeline (GPTBot UA)', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue(
      new Response(SAMPLE_HTML, { status: 200 }),
    );
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('middleware rewrites GPTBot request to handler path', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', { ua: 'GPTBot/1.0' });
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain(`${HANDLER_PATH}/about`);
  });

  it('handler converts HTML to markdown and strips nav/header/footer', async () => {
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    expect(res.status).toBe(200);
    const text = await res.text();
    // Main content present
    expect(text).toContain('About Acme Corp');
    // Structural chrome stripped
    expect(text).not.toContain('Home');
    expect(text).not.toContain('All rights reserved');
  });
});

describe('Integration: .md route pipeline', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue(
      new Response(SAMPLE_HTML, { status: 200 }),
    );
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('middleware rewrites /about.md to handler', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about.md');
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain(`${HANDLER_PATH}/about`);
    expect(res.headers.get('x-middleware-rewrite')).not.toContain('.md');
  });

  it('handler serves markdown for rewritten .md path', async () => {
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/markdown');
  });
});

describe('Integration: Accept: text/markdown pipeline', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue(
      new Response(SAMPLE_HTML, { status: 200 }),
    );
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('middleware rewrites Accept: text/markdown request to handler', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', { headers: { accept: 'text/markdown' } });
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain(`${HANDLER_PATH}/about`);
  });

  it('handler returns markdown content', async () => {
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    expect(res.headers.get('content-type')).toContain('text/markdown');
    const text = await res.text();
    expect(text).toContain('About Acme Corp');
  });
});

describe('Integration: Normal browser pass-through', () => {
  it('middleware does not rewrite normal Chrome request', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', {
      ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('middleware passes through requests with no User-Agent', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about');
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });
});

describe('Integration: Internal header bypass', () => {
  it('middleware passes through request with x-ai-ready-internal header even for AI UA', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/about', {
      ua: 'GPTBot/1.0',
      headers: { [INTERNAL_HEADER]: 'true' },
    });
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });
});

describe('Integration: data-ai-hidden exclusion', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue(
      new Response(SAMPLE_HTML, { status: 200 }),
    );
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('cookie banner wrapped in data-ai-hidden is not in markdown output', async () => {
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    const text = await res.text();
    expect(text).not.toContain('We use cookies');
    expect(text).not.toContain('Accept All');
    expect(text).not.toContain('cookie-banner');
  });

  it('main content is still present after data-ai-hidden is stripped', async () => {
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    const text = await res.text();
    expect(text).toContain('About Acme Corp');
    expect(text).toContain('Alice Johnson');
  });
});

describe('Integration: llms.txt generation', () => {
  it('generates llms.txt with site title and page list', () => {
    const result = generateLlmsTxt({
      siteTitle: 'Acme Corp',
      siteDescription: 'Leading technology company',
      pages: [
        { path: '/about', title: 'About Us', description: 'Learn about our company' },
        { path: '/blog', title: 'Blog' },
      ],
    });
    expect(result).toContain('# Acme Corp');
    expect(result).toContain('> Leading technology company');
    expect(result).toContain('## Pages');
    expect(result).toContain('[About Us](/about.md)');
    expect(result).toContain('[Blog](/blog.md)');
  });

  it('middleware rewrites /llms.txt to handler /__llms path', async () => {
    const middleware = createMiddleware();
    const req = makeRequest('/llms.txt');
    const res = await middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain('/__llms');
  });

  it('handler returns llms.txt content as text/plain', async () => {
    const handler = createHandler({
      siteTitle: 'Acme Corp',
      pages: [{ path: '/about', title: 'About Us' }],
    });
    const req = makeHandlerRequest('/__llms');
    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    const text = await res.text();
    expect(text).toContain('Acme Corp');
  });
});

describe('Integration: 404 propagation', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue(new Response('Not Found', { status: 404 }));
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('handler returns 404 when upstream page returns 404', async () => {
    const handler = createHandler();
    const req = makeHandlerRequest('/missing-page');
    const res = await handler(req);
    expect(res.status).toBe(404);
  });

  it('handler returns 500 when upstream returns 500', async () => {
    mockFetch.mockResolvedValue(new Response('Server Error', { status: 500 }));
    const handler = createHandler();
    const req = makeHandlerRequest('/broken-page');
    const res = await handler(req);
    expect(res.status).toBe(500);
  });
});
