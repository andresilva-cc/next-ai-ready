import domino from '@mixmark-io/domino';
import { ELEMENTS_TO_STRIP } from './constants';

export function stripForAI(html: string): string {
  const doc = domino.createDocument(html, true);

  for (const tag of ELEMENTS_TO_STRIP) {
    const elements = Array.from(doc.querySelectorAll(tag));
    for (const el of elements) {
      el.parentNode?.removeChild(el);
    }
  }

  const hidden = Array.from(doc.querySelectorAll('[data-ai-hidden]'));
  for (const el of hidden) {
    el.parentNode?.removeChild(el);
  }

  return doc.documentElement.outerHTML;
}
