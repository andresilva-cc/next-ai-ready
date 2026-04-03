# next-ai-ready

A Next.js plugin that automatically serves clean, structured markdown to AI crawlers. Zero configuration required. Per-element control over what AI agents see.

**What it does:** When an AI crawler (GPTBot, ClaudeBot, PerplexityBot, etc.) visits your Next.js site, it receives clean markdown instead of noisy HTML. Human visitors see your normal pages, completely unchanged.

## Installation

```bash
npm install next-ai-ready
```

Requires Next.js 14+ (App Router) and React 18+.

## Setup

Three files. Under 5 minutes.

### 1. Middleware

Create or update `middleware.ts` in your project root:

```ts
import { createMiddleware } from 'next-ai-ready/middleware';

export const middleware = createMiddleware();

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|ai-ready).*)'],
};
```

The middleware runs in Next.js Edge Runtime. It detects AI crawlers by User-Agent, `.md` URL suffixes, and `Accept: text/markdown` headers, then rewrites the request to the route handler for conversion.

### 2. Route Handler

Create `app/ai-ready/[[...path]]/route.ts`:

```ts
import { createHandler } from 'next-ai-ready/handler';

export const GET = createHandler({
  siteTitle: 'My Site',
  siteDescription: 'A short description of your site',
  pages: [
    { path: '/', title: 'Home', description: 'Welcome to our site' },
    { path: '/about', title: 'About', description: 'About our company' },
    { path: '/blog', title: 'Blog' },
  ],
});
```

The route handler runs in Node.js runtime. It fetches your page's server-rendered HTML internally, strips non-content elements (scripts, styles, nav, footer, header), converts to markdown via [Turndown](https://github.com/mixmark-io/turndown), and returns it.

The `pages` array is used to generate `/llms.txt` and `/llms-full.txt`. Pages without a `description` are listed without one.

**Important:** Use `[[...path]]` (optional catch-all with double brackets), not `[...path]`. The optional catch-all is needed to handle the root path `/`.

### 3. AIHidden Component (Optional)

Wrap any element with `<AIHidden>` to exclude it from the markdown served to AI crawlers. It renders normally for human visitors.

```tsx
import { AIHidden } from 'next-ai-ready/components';

export default function Layout({ children }) {
  return (
    <>
      <AIHidden>
        <CookieBanner />
      </AIHidden>
      <main>{children}</main>
      <AIHidden as="footer">
        <p>Copyright 2026</p>
      </AIHidden>
    </>
  );
}
```

The `as` prop changes the rendered HTML element (default: `div`). The component works by rendering a `data-ai-hidden` attribute that the conversion pipeline strips before converting to markdown.

Note: `<nav>`, `<header>`, `<footer>`, `<script>`, `<style>`, `<noscript>`, `<iframe>`, and `<svg>` elements are stripped automatically. `<AIHidden>` is for everything else -- cookie banners, promotional sidebars, login forms, or any content you don't want AI to see.

## How It Works

```
Browser (Chrome, Firefox)         --> Normal HTML page (unchanged)
AI Crawler (GPTBot, ClaudeBot)    --> Clean markdown via Turndown
GET /page.md                      --> Markdown version of /page
Accept: text/markdown             --> Markdown response
GET /llms.txt                     --> Site index (llmstxt.org format)
GET /llms-full.txt                --> Full markdown of all configured pages
```

The architecture uses two components:

1. **Middleware** (Edge Runtime) -- detects AI requests and rewrites to the handler. Lightweight (~2 KB), no heavy dependencies.
2. **Route Handler** (Node.js Runtime) -- fetches the page HTML internally, strips non-content elements, converts to markdown. Uses [Turndown](https://github.com/mixmark-io/turndown) with GFM support (tables, strikethrough, task lists).

An internal `x-ai-ready-internal` header prevents infinite loops when the handler fetches pages from itself.

## Supported AI Crawlers

Detected automatically by User-Agent:

| Crawler | Organization |
|---|---|
| GPTBot, ChatGPT-User, OAI-SearchBot | OpenAI |
| ClaudeBot, Claude-Web, anthropic-ai | Anthropic |
| PerplexityBot | Perplexity |
| Google-Extended, GoogleOther | Google |
| Applebot-Extended | Apple |
| cohere-ai | Cohere |
| Bytespider | ByteDance |
| CCBot | Common Crawl |
| Meta-ExternalAgent | Meta |
| Amazonbot | Amazon |

You can add custom patterns:

```ts
export const middleware = createMiddleware({
  additionalUAs: [/MyCustomBot/i, /InternalCrawler/i],
});
```

## Configuration

### Middleware Options

```ts
createMiddleware({
  // Internal handler route path (default: '/ai-ready')
  handlerPath: '/ai-ready',

  // Additional UA patterns beyond the built-in 15
  additionalUAs: [/MyBot/i],
});
```

### Handler Options

```ts
createHandler({
  // Pages listed in llms.txt / llms-full.txt
  pages: [
    { path: '/docs', title: 'Documentation', description: 'API docs' },
  ],

  // Site metadata for llms.txt header
  siteTitle: 'My Site',
  siteDescription: 'What this site is about',

  // Override auto-detected base URL (auto-detects from Host header or VERCEL_URL)
  baseUrl: 'https://mysite.com',
});
```

## Package Exports

The package is tree-shakeable with separate entry points:

| Import | Runtime | Contains |
|---|---|---|
| `next-ai-ready/middleware` | Edge | UA detection, request rewriting (~2 KB) |
| `next-ai-ready/handler` | Node.js | HTML fetching, stripping, Turndown conversion |
| `next-ai-ready/components` | Client | `<AIHidden>` React component (~500 B) |
| `next-ai-ready` | All | Barrel export of everything |

Importing `next-ai-ready/middleware` does **not** bundle Turndown or React. Importing `next-ai-ready/components` does **not** bundle server code.

## llms.txt

The plugin auto-generates `llms.txt` and `llms-full.txt` following the [llmstxt.org](https://llmstxt.org) specification:

**`/llms.txt`** -- a site index:
```
# My Site

> What this site is about

## Pages

- [Documentation](/docs.md): API docs
- [Blog](/blog.md)
```

**`/llms-full.txt`** -- full markdown content of every configured page, concatenated with `---` dividers.

## Existing Middleware

If you already have middleware, compose them:

```ts
import { createMiddleware } from 'next-ai-ready/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const aiMiddleware = createMiddleware();

export function middleware(request: NextRequest) {
  // Your custom logic first
  if (request.nextUrl.pathname.startsWith('/admin')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Then AI handling
  return aiMiddleware(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|ai-ready).*)'],
};
```

## Development

```bash
npm install          # Install dependencies
npm run build        # Build with tsup (ESM + CJS + types)
npm test             # Run tests with vitest (124 tests)
npm run typecheck    # TypeScript type checking
```

## License

MIT
