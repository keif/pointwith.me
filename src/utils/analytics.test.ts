import {scriptTagHtml} from '@fullybakedlabs/analytics';
import {afterEach, describe, expect, it} from 'vitest';
import {
    analyticsConfig,
    cleanPath,
    cleanUrl,
    scrubPayload,
    tagUmamiScript,
} from '@/utils/analytics';

const ORIGIN = 'https://pointpal.app';

describe('analyticsConfig', () => {
    it('has a real Umami website ID, not the placeholder', () => {
        expect(analyticsConfig.websiteId).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
        );
    });

    it('renders the tag for pointpal.app only', () => {
        const html = scriptTagHtml({...analyticsConfig, enabled: true});
        expect(html).toContain('data-domains="pointpal.app"');
        expect(html).toContain('https://analytics.fullybakedlabs.com/script.js');
    });

    it('renders nothing when disabled or provider is none', () => {
        expect(scriptTagHtml({...analyticsConfig, enabled: false})).toBe('');
        expect(scriptTagHtml({...analyticsConfig, provider: 'none'})).toBe('');
    });
});

describe('cleanPath', () => {
    it.each([
        ['/table/user123/table456', '/table'],
        ['/table/user123/table456/', '/table'],
        ['/table', '/table'],
        ['/table/', '/table'],
        ['/', '/'],
        ['/about', '/about'],
        ['/dashboard', '/dashboard'],
        ['/settings/jira/callback', '/settings/jira/callback'],
        ['/tables-are-fun', '/tables-are-fun'],
        ['/TABLE/user123/table456', '/table'],
        ['/Table/user123/table456', '/table'],
        ['/%74able/user123/table456', '/table'],
        ['/%54ABLE/user123/table456', '/table'],
        ['//table/user123/table456', '/table'],
        ['/table/%E0%A4%A', '/table'],
        ['/%E0%A4%A', '/%E0%A4%A'],
    ])('%s -> %s', (input, expected) => {
        expect(cleanPath(input)).toBe(expected);
    });
});

describe('cleanUrl', () => {
    it('drops query and hash and hides table IDs on same-origin URLs', () => {
        expect(cleanUrl(`${ORIGIN}/table/u1/t1?x=1#y`, ORIGIN)).toBe('/table');
        expect(cleanUrl('/settings/jira/callback?code=SECRET&state=abc', ORIGIN)).toBe(
            '/settings/jira/callback',
        );
    });

    it('keeps only origin and path for other origins, and drops unparseable input', () => {
        expect(cleanUrl('https://example.com/a?b=1#c', ORIGIN)).toBe('https://example.com/a');
        expect(cleanUrl('http://[bad', ORIGIN)).toBe('');
    });
});

describe('scrubPayload', () => {
    // jsdom's origin is http://localhost:3000, so build same-origin URLs from it.
    const here = window.location.origin;

    it('cleans url and referrer, leaving other fields alone', () => {
        const out = scrubPayload('event', {
            url: `${here}/table/u1/t1`,
            referrer: `${here}/table/u1/t2?x=1`,
        });
        expect(out).toEqual({url: '/table', referrer: '/table'});
    });

    it('tolerates a payload with no url or referrer', () => {
        expect(scrubPayload('event', {})).toEqual({});
    });
});

describe('tagUmamiScript', () => {
    afterEach(() => {
        document.head.replaceChildren();
    });

    it('sets the scrubbing and exclusion attributes on the loaded tag', () => {
        const el = document.createElement('script');
        el.setAttribute('data-website-id', 'x');
        document.head.appendChild(el);
        tagUmamiScript();
        expect(el.getAttribute('data-before-send')).toBe('umamiBeforeSend');
        expect(el.getAttribute('data-exclude-search')).toBe('true');
        expect(el.getAttribute('data-exclude-hash')).toBe('true');
    });

    it('does nothing when the tag is absent', () => {
        expect(() => tagUmamiScript()).not.toThrow();
    });
});
