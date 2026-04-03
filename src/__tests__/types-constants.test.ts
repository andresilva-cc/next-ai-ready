import { describe, it, expect } from 'vitest';
import {
  INTERNAL_HEADER,
  INTERNAL_UA,
  DEFAULT_HANDLER_PATH,
  MARKDOWN_CONTENT_TYPE,
  PLAIN_TEXT_CONTENT_TYPE,
  ELEMENTS_TO_STRIP,
} from '../constants';

describe('constants', () => {
  it('INTERNAL_HEADER is defined', () => {
    expect(INTERNAL_HEADER).toBe('x-ai-ready-internal');
  });

  it('INTERNAL_UA is defined', () => {
    expect(INTERNAL_UA).toBe('next-ai-ready-internal');
  });

  it('DEFAULT_HANDLER_PATH is defined', () => {
    expect(DEFAULT_HANDLER_PATH).toBe('/ai-ready');
  });

  it('MARKDOWN_CONTENT_TYPE is defined', () => {
    expect(MARKDOWN_CONTENT_TYPE).toBe('text/markdown; charset=utf-8');
  });

  it('PLAIN_TEXT_CONTENT_TYPE is defined', () => {
    expect(PLAIN_TEXT_CONTENT_TYPE).toBe('text/plain; charset=utf-8');
  });

  it('ELEMENTS_TO_STRIP contains all 8 required tags', () => {
    expect(ELEMENTS_TO_STRIP).toContain('script');
    expect(ELEMENTS_TO_STRIP).toContain('style');
    expect(ELEMENTS_TO_STRIP).toContain('nav');
    expect(ELEMENTS_TO_STRIP).toContain('footer');
    expect(ELEMENTS_TO_STRIP).toContain('header');
    expect(ELEMENTS_TO_STRIP).toContain('noscript');
    expect(ELEMENTS_TO_STRIP).toContain('iframe');
    expect(ELEMENTS_TO_STRIP).toContain('svg');
    expect(ELEMENTS_TO_STRIP).toHaveLength(8);
  });
});
