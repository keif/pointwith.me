import type {AnalyticsConfig} from '@fullybakedlabs/analytics';
import {createBrowserAnalytics} from '@fullybakedlabs/analytics/browser';

// Swapping providers is a config edit here. `domains` keeps dev and previews out of the stats.
export const analyticsConfig: AnalyticsConfig = {
    provider: 'umami',
    host: 'https://analytics.fullybakedlabs.com',
    websiteId: '9bbc2d23-1a04-44b1-8da0-316356350f8c',
    domains: ['pointpal.app'],
    enabled: import.meta.env.PROD,
};

export const analytics = createBrowserAnalytics(analyticsConfig);

// Table URLs carry the owner's user ID and the table ID, so every /table/... view reports as /table.
// React Router matches case-insensitively and decodes the path, so match the same way here.
export const cleanPath = (pathname: string): string => {
    let decoded = pathname;
    try {
        decoded = decodeURIComponent(pathname);
    } catch {
        // Malformed escapes: match on the raw path.
    }
    return /^\/+table(\/|$)/i.test(decoded) ? '/table' : pathname;
};

// Same-origin URLs lose their query and hash and get the path cleaned; other origins keep only
// origin and path, since their query strings can carry identifiers too.
export const cleanUrl = (raw: string, origin = window.location.origin): string => {
    try {
        const url = new URL(raw, origin);
        return url.origin === origin ? cleanPath(url.pathname) : url.origin + url.pathname;
    } catch {
        return '';
    }
};

type UmamiPayload = { url?: string; referrer?: string };

// Umami calls this (via data-before-send) just before each request is sent.
export const scrubPayload = (_type: string, payload: UmamiPayload): UmamiPayload => {
    if (payload.url) payload.url = cleanUrl(payload.url);
    if (payload.referrer) payload.referrer = cleanUrl(payload.referrer);
    return payload;
};

// Umami reads these attributes when the tracker runs, so they are set right after load() queues it.
export const tagUmamiScript = (): void => {
    const el = document.querySelector('script[data-website-id]');
    if (!el) return;
    el.setAttribute('data-before-send', 'umamiBeforeSend');
    el.setAttribute('data-exclude-search', 'true');
    el.setAttribute('data-exclude-hash', 'true');
};

export const startAnalytics = (): void => {
    (window as unknown as { umamiBeforeSend: typeof scrubPayload }).umamiBeforeSend = scrubPayload;
    analytics.load();
    tagUmamiScript();
};
