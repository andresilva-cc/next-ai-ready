import { describe, it, expect, vi } from 'vitest';
import { generateLlmsTxt, generateLlmsFullTxt } from '../llms';
import type { LlmsConfig } from '../types';

const basicConfig: LlmsConfig = {
  pages: [
    { path: '/about', title: 'About Us', description: 'Learn about our company' },
    { path: '/blog', title: 'Blog' },
    { path: '/contact', title: 'Contact', description: 'Get in touch' },
  ],
};

describe('generateLlmsTxt', () => {
  it('includes site title when provided', () => {
    const result = generateLlmsTxt({ ...basicConfig, siteTitle: 'My Site' });
    expect(result).toContain('# My Site');
  });

  it('omits title line when no siteTitle', () => {
    const result = generateLlmsTxt(basicConfig);
    expect(result).not.toMatch(/^# /m);
  });

  it('includes site description when provided', () => {
    const result = generateLlmsTxt({
      ...basicConfig,
      siteTitle: 'My Site',
      siteDescription: 'The best site',
    });
    expect(result).toContain('> The best site');
  });

  it('omits description line when no siteDescription', () => {
    const result = generateLlmsTxt({ ...basicConfig, siteTitle: 'My Site' });
    expect(result).not.toContain('> ');
  });

  it('lists pages with title and path', () => {
    const result = generateLlmsTxt(basicConfig);
    expect(result).toContain('- [About Us](/about.md)');
    expect(result).toContain('- [Blog](/blog.md)');
  });

  it('includes description after colon when page has description', () => {
    const result = generateLlmsTxt(basicConfig);
    expect(result).toContain('- [About Us](/about.md): Learn about our company');
    expect(result).toContain('- [Contact](/contact.md): Get in touch');
  });

  it('omits colon and description when page has no description', () => {
    const result = generateLlmsTxt(basicConfig);
    expect(result).toContain('- [Blog](/blog.md)');
    expect(result).not.toMatch(/- \[Blog\].*:/);
  });

  it('includes ## Pages header', () => {
    const result = generateLlmsTxt(basicConfig);
    expect(result).toContain('## Pages');
  });

  it('returns empty pages section for empty pages array', () => {
    const result = generateLlmsTxt({ pages: [] });
    expect(result).toContain('## Pages');
  });

  it('produces full output with all sections', () => {
    const result = generateLlmsTxt({
      ...basicConfig,
      siteTitle: 'My Site',
      siteDescription: 'A great site',
    });
    expect(result).toContain('# My Site');
    expect(result).toContain('> A great site');
    expect(result).toContain('## Pages');
    expect(result).toContain('- [About Us](/about.md): Learn about our company');
  });
});

describe('generateLlmsFullTxt', () => {
  it('calls fetchPage for each page', async () => {
    const fetchPage = vi.fn().mockResolvedValue('# About\n\nContent');
    await generateLlmsFullTxt(basicConfig, fetchPage);
    expect(fetchPage).toHaveBeenCalledTimes(basicConfig.pages.length);
    expect(fetchPage).toHaveBeenCalledWith('/about');
    expect(fetchPage).toHaveBeenCalledWith('/blog');
    expect(fetchPage).toHaveBeenCalledWith('/contact');
  });

  it('concatenates pages with --- dividers', async () => {
    const fetchPage = vi.fn().mockResolvedValue('page content');
    const result = await generateLlmsFullTxt(basicConfig, fetchPage);
    expect(result).toContain('---');
  });

  it('includes ## {title} header for each page', async () => {
    const fetchPage = vi.fn().mockResolvedValue('page content');
    const result = await generateLlmsFullTxt(basicConfig, fetchPage);
    expect(result).toContain('## About Us');
    expect(result).toContain('## Blog');
    expect(result).toContain('## Contact');
  });

  it('includes the fetched markdown content for each page', async () => {
    const fetchPage = vi.fn().mockImplementation((path: string) => {
      if (path === '/about') return Promise.resolve('About page content');
      if (path === '/blog') return Promise.resolve('Blog content');
      return Promise.resolve('Other content');
    });
    const result = await generateLlmsFullTxt(basicConfig, fetchPage);
    expect(result).toContain('About page content');
    expect(result).toContain('Blog content');
  });

  it('handles fetchPage errors gracefully without throwing', async () => {
    const fetchPage = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(generateLlmsFullTxt(basicConfig, fetchPage)).resolves.toBeDefined();
  });

  it('includes error notice when fetchPage fails for a page', async () => {
    const fetchPage = vi.fn().mockImplementation((path: string) => {
      if (path === '/about') return Promise.reject(new Error('Fetch failed'));
      return Promise.resolve('Good content');
    });
    const result = await generateLlmsFullTxt(basicConfig, fetchPage);
    expect(result.toLowerCase()).toContain('error');
    expect(result).toContain('Good content');
  });
});
