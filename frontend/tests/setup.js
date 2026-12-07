import { afterEach, beforeEach, vi } from 'vitest';
import { enableAutoUnmount } from '@vue/test-utils';

enableAutoUnmount(afterEach);
const queries = new Set();
export function setReducedMotion(matches) {
    for (const query of queries) {
        query.matches = matches;
        query.dispatchEvent(new Event('change'));
    }
}
beforeEach(() => {
    if (typeof document === 'undefined') return;
    queries.clear();
    vi.stubGlobal(
        'matchMedia',
        vi.fn((media) => {
            const query = new EventTarget();
            Object.assign(query, { media, matches: false });
            queries.add(query);
            return query;
        }),
    );
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn();
    Element.prototype.scrollBy = vi.fn();
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    if (typeof document !== 'undefined') document.body.innerHTML = '';
});
