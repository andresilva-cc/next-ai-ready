import { describe, it, expect } from 'vitest';
import { convertToMarkdown } from '../convert';

describe('convertToMarkdown', () => {
  it('converts h1 to ATX heading', () => {
    const result = convertToMarkdown('<html><body><h1>Title</h1></body></html>');
    expect(result.trim()).toMatch(/^# Title/m);
  });

  it('converts h2 to ATX heading', () => {
    const result = convertToMarkdown('<html><body><h2>Sub</h2></body></html>');
    expect(result.trim()).toMatch(/^## Sub/m);
  });

  it('converts h3-h6 to ATX headings', () => {
    expect(convertToMarkdown('<html><body><h3>H3</h3></body></html>')).toMatch(/^### H3/m);
    expect(convertToMarkdown('<html><body><h4>H4</h4></body></html>')).toMatch(/^#### H4/m);
    expect(convertToMarkdown('<html><body><h5>H5</h5></body></html>')).toMatch(/^##### H5/m);
    expect(convertToMarkdown('<html><body><h6>H6</h6></body></html>')).toMatch(/^###### H6/m);
  });

  it('preserves paragraph text', () => {
    const result = convertToMarkdown('<html><body><p>Hello World</p></body></html>');
    expect(result).toContain('Hello World');
  });

  it('converts code blocks to fenced style', () => {
    const result = convertToMarkdown('<html><body><pre><code>const x = 1;</code></pre></body></html>');
    expect(result).toContain('```');
    expect(result).toContain('const x = 1;');
  });

  it('converts HTML tables to GFM pipe-table format', () => {
    const html = `<html><body><table>
      <thead><tr><th>Name</th><th>Age</th></tr></thead>
      <tbody><tr><td>Alice</td><td>30</td></tr></tbody>
    </table></body></html>`;
    const result = convertToMarkdown(html);
    expect(result).toContain('|');
    expect(result).toContain('Name');
    expect(result).toContain('Alice');
  });

  it('resolves relative links when baseUrl is provided', () => {
    const result = convertToMarkdown(
      '<html><body><a href="/about">Link</a></body></html>',
      { baseUrl: 'https://example.com' },
    );
    expect(result).toContain('https://example.com/about');
  });

  it('preserves absolute links unchanged', () => {
    const result = convertToMarkdown(
      '<html><body><a href="https://external.com">Link</a></body></html>',
      { baseUrl: 'https://example.com' },
    );
    expect(result).toContain('https://external.com');
    expect(result).not.toContain('https://example.com/https');
  });

  it('resolves relative image src when baseUrl is provided', () => {
    const result = convertToMarkdown(
      '<html><body><img src="/img/logo.png" alt="Logo" /></body></html>',
      { baseUrl: 'https://example.com' },
    );
    expect(result).toContain('https://example.com/img/logo.png');
    expect(result).toContain('Logo');
    expect(result).toMatch(/!\[Logo\]\(https:\/\/example\.com\/img\/logo\.png\)/);
  });

  it('strips script content before converting', () => {
    const result = convertToMarkdown(
      '<html><body><script>alert("x")</script><p>Content</p></body></html>',
    );
    expect(result).toContain('Content');
    expect(result).not.toContain('alert');
  });

  it('strips nav content before converting', () => {
    const result = convertToMarkdown(
      '<html><body><nav>Nav</nav><p>Body</p></body></html>',
    );
    expect(result).toContain('Body');
    expect(result).not.toContain('Nav');
  });

  it('strips data-ai-hidden content before converting', () => {
    const result = convertToMarkdown(
      '<html><body><div data-ai-hidden><p>Hidden</p></div><p>Visible</p></body></html>',
    );
    expect(result).toContain('Visible');
    expect(result).not.toContain('Hidden');
  });

  it('returns a non-empty string for valid HTML input', () => {
    const result = convertToMarkdown('<html><body><p>Hello</p></body></html>');
    expect(result.length).toBeGreaterThan(0);
  });
});
