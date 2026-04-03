import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { AIHidden } from '../components/ai-hidden';

describe('AIHidden', () => {
  it('renders children inside a div by default', () => {
    const html = renderToStaticMarkup(<AIHidden>content</AIHidden>);
    expect(html).toBe('<div data-ai-hidden="">content</div>');
  });

  it('renders data-ai-hidden attribute as empty string', () => {
    const html = renderToStaticMarkup(<AIHidden>test</AIHidden>);
    expect(html).toContain('data-ai-hidden=""');
  });

  it('renders a span when as="span"', () => {
    const html = renderToStaticMarkup(<AIHidden as="span">content</AIHidden>);
    expect(html).toBe('<span data-ai-hidden="">content</span>');
  });

  it('renders a section when as="section"', () => {
    const html = renderToStaticMarkup(<AIHidden as="section">content</AIHidden>);
    expect(html).toBe('<section data-ai-hidden="">content</section>');
  });

  it('renders nested children', () => {
    const html = renderToStaticMarkup(
      <AIHidden>
        <p>nested</p>
      </AIHidden>,
    );
    expect(html).toContain('<p>nested</p>');
    expect(html).toContain('data-ai-hidden=""');
  });
});
