import { describe, it, expect } from 'vitest';
import { stripForAI } from '../strip';

describe('stripForAI', () => {
  it('removes script tags and content', () => {
    const result = stripForAI('<html><body><script>alert("x")</script><p>content</p></body></html>');
    expect(result).not.toContain('alert');
    expect(result).not.toContain('<script');
    expect(result).toContain('content');
  });

  it('removes style tags and content', () => {
    const result = stripForAI('<html><body><style>.foo{color:red}</style><p>content</p></body></html>');
    expect(result).not.toContain('color:red');
    expect(result).not.toContain('<style');
    expect(result).toContain('content');
  });

  it('removes nav tags and content', () => {
    const result = stripForAI('<html><body><nav><a href="/">Home</a></nav><p>content</p></body></html>');
    expect(result).not.toContain('<nav');
    expect(result).not.toContain('Home');
    expect(result).toContain('content');
  });

  it('removes footer tags and content', () => {
    const result = stripForAI('<html><body><footer>Copyright 2024</footer><p>content</p></body></html>');
    expect(result).not.toContain('<footer');
    expect(result).not.toContain('Copyright 2024');
    expect(result).toContain('content');
  });

  it('removes header tags and content', () => {
    const result = stripForAI('<html><body><header><h1>Logo</h1></header><p>content</p></body></html>');
    expect(result).not.toContain('<header');
    expect(result).not.toContain('Logo');
    expect(result).toContain('content');
  });

  it('removes noscript tags and content', () => {
    const result = stripForAI('<html><body><noscript>Enable JS</noscript><p>content</p></body></html>');
    expect(result).not.toContain('<noscript');
    expect(result).not.toContain('Enable JS');
    expect(result).toContain('content');
  });

  it('removes iframe tags and content', () => {
    const result = stripForAI('<html><body><iframe src="https://example.com"></iframe><p>content</p></body></html>');
    expect(result).not.toContain('<iframe');
    expect(result).toContain('content');
  });

  it('removes svg tags and content', () => {
    const result = stripForAI('<html><body><svg><circle r="5"/></svg><p>content</p></body></html>');
    expect(result).not.toContain('<svg');
    expect(result).not.toContain('circle');
    expect(result).toContain('content');
  });

  it('removes elements with data-ai-hidden attribute', () => {
    const result = stripForAI('<html><body><div data-ai-hidden=""><p>hidden</p></div><p>visible</p></body></html>');
    expect(result).not.toContain('hidden');
    expect(result).toContain('visible');
  });

  it('removes nested children of data-ai-hidden element', () => {
    const result = stripForAI('<html><body><section data-ai-hidden><p>child content</p><span>also hidden</span></section><p>visible</p></body></html>');
    expect(result).not.toContain('child content');
    expect(result).not.toContain('also hidden');
    expect(result).toContain('visible');
  });

  it('preserves main, article, section, p, headings, a, ul, ol, table', () => {
    const html = `<html><body>
      <main>
        <article>
          <h1>Title</h1>
          <h2>Subtitle</h2>
          <p>Paragraph</p>
          <a href="/link">Link text</a>
          <ul><li>Item 1</li></ul>
          <ol><li>Ordered 1</li></ol>
          <table><tr><td>Cell</td></tr></table>
        </article>
      </main>
    </body></html>`;
    const result = stripForAI(html);
    expect(result).toContain('Title');
    expect(result).toContain('Subtitle');
    expect(result).toContain('Paragraph');
    expect(result).toContain('Link text');
    expect(result).toContain('Item 1');
    expect(result).toContain('Ordered 1');
    expect(result).toContain('Cell');
  });

  it('does not alter text content of preserved elements', () => {
    const result = stripForAI('<html><body><p>Hello World</p></body></html>');
    expect(result).toContain('Hello World');
  });
});
