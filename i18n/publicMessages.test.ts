import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { AbstractIntlMessages } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { pickPublicMessages, PUBLIC_CLIENT_NAMESPACES } from '@/i18n/publicMessages';
import enCatalog from '@/messages/en.json';

// Arrays in the catalog do not fit next-intl's message type, so cast once here.
const en = enCatalog as unknown as AbstractIntlMessages;
const ROOT = process.cwd();
const ENTRY_FILES = [
    'app/(landing)/layout.tsx',
    'components/landing/LandingPage.tsx',
    'components/forBusiness/ForBusinessPage.tsx',
    'components/occasions/OccasionPage.tsx',
    'components/qrWedding/QrWeddingPage.tsx',
    'components/site/home/HomeContent.tsx',
    'components/site/invitation/InvitationContent.tsx',
    'components/site/socialFeed/SocialFeedContent.tsx',
    'components/site/qr/QrContent.tsx',
    'components/site/shared/SiteShell.tsx',
    'components/site/shared/SiteHeader.tsx',
    'components/site/shared/SiteFooter.tsx',
    'components/site/shared/SitePlans.tsx',
    'components/site/shared/SiteFaq.tsx',
    'components/site/shared/SiteShowcase.tsx',
];
// Loaded on demand with its own messages (see CreateEventWizardMessages); its namespaces are not
// shipped with public pages, and i18n/createWizardMessages.test.ts checks them instead.
const LAZY_BOUNDARIES = new Set([path.join(ROOT, 'components/event/create/wizard/CreateEventDialog.tsx')]);

function resolveImport(specifier: string): string | null {
    if (!specifier.startsWith('@/')) return null;
    const base = path.join(ROOT, specifier.slice(2));
    for (const suffix of ['.tsx', '.ts', '/index.tsx', '/index.ts']) {
        if (existsSync(base + suffix)) return base + suffix;
    }
    return null;
}

// Collects every namespace read with useTranslations() in a client component
// or hook reachable from the landing page. A client component is one with 'use client', or one that such a file imports.
function collectClientNamespaces(): Set<string> {
    const seen = new Set<string>();
    const namespaces = new Set<string>();

    const walk = (file: string, fromClient: boolean) => {
        if (LAZY_BOUNDARIES.has(file)) return;
        const source = readFileSync(file, 'utf8');
        const isClient = fromClient || source.startsWith("'use client'");
        const visit = `${file}:${isClient}`;
        if (seen.has(visit)) return;
        seen.add(visit);
        if (isClient) for (const match of source.matchAll(/useTranslations\('([^']+)'\)/g)) namespaces.add(match[1]);
        for (const match of source.matchAll(/(?:from|import\()\s*'(@\/[^']+)'/g)) {
            const resolved = resolveImport(match[1]);
            if (resolved) walk(resolved, isClient);
        }
    };

    for (const entry of ENTRY_FILES) walk(path.join(ROOT, entry), false);
    return namespaces;
}

function isCovered(namespace: string): boolean {
    return PUBLIC_CLIENT_NAMESPACES.some((listed) => namespace === listed || namespace.startsWith(`${listed}.`));
}

describe('PUBLIC_CLIENT_NAMESPACES', () => {
    it('covers every namespace a landing client island reads', () => {
        const missing = [...collectClientNamespaces()].filter((namespace) => !isCovered(namespace));
        expect(missing).toEqual([]);
    });

    it('lists only namespaces that exist in the catalog', () => {
        const picked = pickPublicMessages(en, true);
        for (const namespace of PUBLIC_CLIENT_NAMESPACES) {
            const value = namespace.split('.').reduce<unknown>((current, key) => (current as Record<string, unknown> | undefined)?.[key], picked);
            expect(value, namespace).toBeDefined();
        }
    });
});

describe('pickPublicMessages', () => {
    it('drops everything outside the listed namespaces', () => {
        const picked = pickPublicMessages(en, true);
        expect(Object.keys(picked).sort()).toEqual([
            'AccountDrawer',
            'CookieConsent',
            'Durations',
            'ForBusinessPage',
            'ImageAlt',
            'LandingPage',
            'LanguageSwitcher',
            'Modules',
            'NewsletterForm',
            'PageErrorState',
            'PartnerCard',
            'PlanNames',
            'SaveMyDateStorefront',
            'SiteNotice',
            'SiteShared',
        ]);
        expect(Object.keys(picked.PageErrorState as object)).toEqual(['retry']);
        expect(Object.keys(picked.LandingPage as object).sort()).toEqual([
            'featureDetails',
            'features',
            'hero',
            'imageAlts',
            'pricing',
            'reviews',
            'shell',
            'stack',
        ]);
        expect(picked.RootLayout).toBeUndefined();
    });

    it('leaves the words of the new landing pages out while they are hidden', () => {
        const { SiteShared, ...rest } = pickPublicMessages(en, true);
        expect(SiteShared).toBeDefined();
        expect(pickPublicMessages(en, false)).toEqual(rest);
    });
});
