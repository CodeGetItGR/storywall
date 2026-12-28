import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { circusCard } from '@/components/designs/feed/designedFeedData';
import { useInvitationThemeCards } from '@/hooks/useInvitationThemeCards';
import { SAMPLE_THEME } from '@/lib/invitation/samples';

const apiGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', async (original) => ({ ...(await original<typeof import('@/lib/api/client')>()), api: { get: apiGet } }));

const ROSE = { slug: 'rose', name: 'Rose', eventType: 'WEDDING', cardColor: '#FBE6E4', cardThumbUrl: 'https://media.example/rose.webp' };
const DINO = { slug: 'dino', name: 'Dino', eventType: 'BAPTISM', cardColor: null, cardThumbUrl: null };
const CAPS = { slug: 'caps', name: 'Caps', eventType: 'GRADUATION', cardColor: null, cardThumbUrl: null };
const ROSE_DESIGN = { ...SAMPLE_THEME, colors: { ...SAMPLE_THEME.colors, primary: '#9C4A5A' }, fonts: { ...SAMPLE_THEME.fonts, title: 'Lumiere' } };
const LUMIERE = { key: 'lumiere', familyName: 'Lumiere', fallback: 'serif', url: '/api/theme-fonts/lumiere/1.woff2' };

function wrapper({ children }: { children: ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
    apiGet.mockReset();
    apiGet.mockImplementation(async (path: string) => {
        if (path === '/api/invitation-themes?eventType=WEDDING') return [ROSE];
        if (path === '/api/invitation-themes?eventType=BAPTISM') return [DINO];
        if (path === '/api/invitation-themes?eventType=GRADUATION') return [CAPS];
        if (path === '/api/invitation-themes?eventType=BAPTISM&designs=true') return [DINO, circusCard];
        if (path === '/api/invitation-themes/dino?designs=true') return { ...DINO, design: SAMPLE_THEME, document: {}, assetUrls: {} };
        if (path === '/api/invitation-themes/caps?designs=true') return { ...CAPS, design: SAMPLE_THEME, document: {}, assetUrls: {} };
        if (path === '/api/invitation-themes/rose?designs=true') return { ...ROSE, design: ROSE_DESIGN, document: {}, assetUrls: {} };
        if (path === '/api/invitation-fonts/files') return [LUMIERE];
        throw new Error(`unexpected ${path}`);
    });
});

describe('useInvitationThemeCards', () => {
    it("lists the event type's themes with each one's title font and colour", async () => {
        const { result } = renderHook(() => useInvitationThemeCards('WEDDING', { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.cards[0]?.titleFontFamily).toBe('Lumiere'));
        expect(result.current.cards).toEqual([
            {
                slug: 'rose',
                name: 'Rose',
                cardColor: '#FBE6E4',
                illustrationUrl: 'https://media.example/rose.webp',
                titleFontFamily: 'Lumiere',
                titleColor: '#9C4A5A',
            },
        ]);
    });

    it('declares the uploaded fonts the designs use', async () => {
        const { result } = renderHook(() => useInvitationThemeCards('WEDDING', { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.fontFaces).toContain('font-family:"Lumiere"'));
    });

    it('lists the themes of an event type the public catalogue leaves out, and asks for no others', async () => {
        const { result } = renderHook(() => useInvitationThemeCards('GRADUATION', { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.cards.map((card) => card.slug)).toEqual(['caps']));
        expect(apiGet).not.toHaveBeenCalledWith('/api/invitation-themes?eventType=WEDDING');
    });

    it('asks for nothing, and never loads, for an event type without themes', () => {
        const { result } = renderHook(() => useInvitationThemeCards('SOCIAL_EVENT', { enabled: true }), { wrapper });
        expect(result.current).toMatchObject({ cards: [], isLoading: false });
        expect(apiGet).not.toHaveBeenCalled();
    });

    describe('with the designs made of files (KAN-363)', () => {
        it("draws a design's card from the list alone", async () => {
            const { result } = renderHook(() => useInvitationThemeCards('BAPTISM', { enabled: true, designs: true }), { wrapper });
            await waitFor(() => expect(result.current.cards[0]?.titleFontFamily).toBe(SAMPLE_THEME.fonts.title));
            expect(result.current.cards[1]).toEqual({
                slug: 'to-tsirko',
                name: 'Το τσίρκο',
                cardColor: '#bfe4f1',
                illustrationUrl: null,
                titleFontFamily: "'Playpen Sans','Playpen Sans Fallback',sans-serif",
                titleColor: '#c43a2c',
            });
            expect(apiGet).not.toHaveBeenCalledWith(expect.stringContaining('to-tsirko'));
        });

        it("declares an uploaded font a design's card uses", async () => {
            apiGet.mockImplementation(async (path: string) =>
                path === '/api/invitation-fonts/files' ? [LUMIERE] : [{ ...circusCard, titleFont: 'Lumiere' }],
            );
            const { result } = renderHook(() => useInvitationThemeCards('BAPTISM', { enabled: true, designs: true }), { wrapper });
            await waitFor(() => expect(result.current.cards[0]?.titleFontFamily).toBe("'Lumiere',serif"));
            expect(result.current.fontFaces).toContain('font-family:"Lumiere"');
        });

        it('keeps them out of the lists that ask without them', async () => {
            const both = renderHook(
                () => [useInvitationThemeCards('BAPTISM', { enabled: true, designs: true }), useInvitationThemeCards('BAPTISM', { enabled: true })],
                { wrapper },
            );
            await waitFor(() => expect(both.result.current[1].cards).toHaveLength(1));
            expect(both.result.current[0].cards.map(({ slug }) => slug)).toEqual(['dino', 'to-tsirko']);
            expect(both.result.current[1].cards.map(({ slug }) => slug)).toEqual(['dino']);
        });
    });

    it('asks for nothing while off', () => {
        const { result } = renderHook(() => useInvitationThemeCards('WEDDING', { enabled: false }), { wrapper });
        expect(result.current.cards).toEqual([]);
        expect(apiGet).not.toHaveBeenCalled();
    });
});
