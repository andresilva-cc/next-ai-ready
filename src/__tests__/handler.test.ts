import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/dist/server/web/spec-extension/request';
import { createHandler } from '../handler';
import { INTERNAL_HEADER, INTERNAL_UA, MARKDOWN_CONTENT_TYPE, PLAIN_TEXT_CONTENT_TYPE, PATH_HEADER } from '../constants';

function makeRequest(
  path: string,
  options: {
    headers?: Record<string, string>;
  } = {},
) {
  const headers: Record<string, string> = {
    host: 'localhost:3000',
    ...options.headers,
  };
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

const HANDLER_PREFIX = '/ai-ready';

function makeHandlerRequest(
  subpath: string,
  options: {
    headers?: Record<string, string>;
  } = {},
) {
  return makeRequest(`${HANDLER_PREFIX}${subpath}`, {
    headers: { [PATH_HEADER]: subpath, ...options.headers },
  });
}

describe('createHandler', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.VERCEL_URL;
  });

  it('returns a function', () => {
    const handler = createHandler();
    expect(typeof handler).toBe('function');
  });

  it('returns 400 when x-ai-ready-path header is missing', async () => {
    const handler = createHandler();
    const req = makeRequest(`${HANDLER_PREFIX}/about`);
    const res = await handler(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 for path containing ://', async () => {
    const handler = createHandler();
    const req = makeRequest(`${HANDLER_PREFIX}/about`, {
      headers: { [PATH_HEADER]: '/https://evil.com' },
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 for path not starting with /', async () => {
    const handler = createHandler();
    const req = makeRequest(`${HANDLER_PREFIX}/about`, {
      headers: { [PATH_HEADER]: 'no-slash' },
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
  });

  it('handles /__llms path with text/plain content type', async () => {
    const handler = createHandler({
      pages: [{ path: '/about', title: 'About' }],
      siteTitle: 'My Site',
    });
    const req = makeHandlerRequest('/__llms');
    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    const text = await res.text();
    expect(text).toContain('My Site');
    expect(text).toContain('/about');
  });

  it('handles /__llms-full path with text/plain content type', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>About page</p></body></html>', { status: 200 }),
    );
    const handler = createHandler({
      pages: [{ path: '/about', title: 'About' }],
      siteTitle: 'My Site',
    });
    const req = makeHandlerRequest('/__llms-full');
    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    const text = await res.text();
    expect(text).toContain('About');
  });

  it('fetches the original page for normal paths', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><h1>Hello</h1></body></html>', { status: 200 }),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    await handler(req);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toContain('/about');
    expect((init as RequestInit).headers).toBeDefined();
  });

  it('sends INTERNAL_HEADER and INTERNAL_UA when fetching', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>Content</p></body></html>', { status: 200 }),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/page');
    await handler(req);
    const [, init] = mockFetch.mock.calls[0];
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers[INTERNAL_HEADER]).toBe('true');
    expect(headers['user-agent']).toBe(INTERNAL_UA);
  });

  it('returns same status code when upstream returns non-200', async () => {
    mockFetch.mockResolvedValue(new Response('Not Found', { status: 404 }));
    const handler = createHandler();
    const req = makeHandlerRequest('/missing');
    const res = await handler(req);
    expect(res.status).toBe(404);
  });

  it('returns markdown content type for normal page conversion', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><h1>Test</h1></body></html>', { status: 200 }),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    expect(res.headers.get('content-type')).toBe(MARKDOWN_CONTENT_TYPE);
  });

  it('uses config.baseUrl when provided', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>Hi</p></body></html>', { status: 200 }),
    );
    const handler = createHandler({ baseUrl: 'https://mysite.com' });
    const req = makeHandlerRequest('/about');
    await handler(req);
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('https://mysite.com/about');
  });

  it('falls back to VERCEL_URL env var when no config.baseUrl', async () => {
    process.env.VERCEL_URL = 'myapp.vercel.app';
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>Hi</p></body></html>', { status: 200 }),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    await handler(req);
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('myapp.vercel.app');
  });

  it('uses host header to detect base URL', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>Hi</p></body></html>', { status: 200 }),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/about', {
      headers: { host: 'example.com', 'x-forwarded-proto': 'https' },
    });
    await handler(req);
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('https://example.com/about');
  });

  it('uses x-forwarded-proto for protocol detection', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>Hi</p></body></html>', { status: 200 }),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/about', {
      headers: { host: 'example.com', 'x-forwarded-proto': 'http' },
    });
    await handler(req);
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('http://example.com/about');
  });

  it('converts fetched HTML to markdown', async () => {
    mockFetch.mockResolvedValue(
      new Response(
        '<html><body><h1>Page Title</h1><p>Some content</p></body></html>',
        { status: 200 },
      ),
    );
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    const text = await res.text();
    expect(text).toContain('# Page Title');
    expect(text).toContain('Some content');
  });

  it('works with custom handlerPath (backward compat — path comes from header)', async () => {
    mockFetch.mockResolvedValue(
      new Response('<html><body><p>Hi</p></body></html>', { status: 200 }),
    );
    const handler = createHandler({}, '/custom-handler');
    const req = new NextRequest('http://localhost:3000/custom-handler/about', {
      headers: { host: 'localhost:3000', [PATH_HEADER]: '/about' },
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe(MARKDOWN_CONTENT_TYPE);
  });

  it('returns 502 when fetch throws a network error', async () => {
    mockFetch.mockRejectedValue(new Error('ECONNREFUSED'));
    const handler = createHandler();
    const req = makeHandlerRequest('/about');
    const res = await handler(req);
    expect(res.status).toBe(502);
  });

  it('uses generic error message in llms-full.txt when a page fetch fails', async () => {
    mockFetch.mockRejectedValue(new Error('connect ETIMEDOUT 10.0.0.1:443 — secret internal host'));
    const handler = createHandler({
      pages: [{ path: '/about', title: 'About' }],
    });
    const req = makeHandlerRequest('/__llms-full');
    const res = await handler(req);
    const text = await res.text();
    expect(text).toContain('> Error: could not fetch this page');
    expect(text).not.toContain('secret internal host');
    expect(text).not.toContain('ETIMEDOUT');
  });
});
