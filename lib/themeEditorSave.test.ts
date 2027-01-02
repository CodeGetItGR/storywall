import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { adminTheme, STAGING_THEMES } from '@/lib/__fixtures__/stagingThemes';
import { themeDetails, themeUpdateRequest } from '@/lib/adminInvitationThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { heldCard, holdCard, storedThemeEdits, themeEditorRequest, unusedThemeFiles } from '@/lib/themeEditorSave';
import { readThemeFeed } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';

const [, stored] = STAGING_THEMES.find(([name]) => name === 'wedding-1')!;
const theme = adminTheme(stored, { cardColor: '#AABBCC', cardThumbAssetId: 'card', ogImageAssetId: 'og', productPhotos: [{ mediaId: 'p1', alt: 'Card' }], revision: 6 });
const opened = (dto = theme) => readThemeFeed(dto, themeFeedStart(dto.eventType)).layout;
const edits = (dto = theme) => storedThemeEdits(dto, opened(dto).theme);
const hideFirst = (document: InvitationDocument) => produce(document, (draft) => void (draft.sections[3].visible = false));

describe('themeEditorRequest', () => {
    it.each(STAGING_THEMES)('sends %s back as it was when nothing changed', (_name, item) => {
        const dto = adminTheme(item);
        const request = themeEditorRequest(dto, edits(dto), opened(dto).document, dto.revision);
        expect(request).toEqual({ ...themeUpdateRequest(dto, themeDetails(dto)), design: opened(dto).theme });
        expect(request).not.toHaveProperty('feedDocument');
        expect(request.document).toBe(dto.document);
    });

    it('sends the design, share image and card without a feed version when no section changed', () => {
        const { design } = edits();
        const next = { design: { ...design, colors: { ...design.colors, primary: '#112233' } }, share: { imageId: 'og-2' }, card: { color: null, imageId: 'card-2' } };
        const request = themeEditorRequest(theme, next, opened().document, 6);
        expect(request).toMatchObject({
            revision: 6,
            ogImageAssetId: 'og-2',
            cardColor: null,
            cardThumbAssetId: 'card-2',
            name: theme.name,
            slug: theme.slug,
            status: 'ACTIVE',
            productPhotos: theme.productPhotos,
            design: { colors: { primary: '#112233' } },
        });
        expect(request).not.toHaveProperty('feedDocument');
    });

    it('sends the sections once one changed', () => {
        const changed = hideFirst(opened().document);
        expect(themeEditorRequest(theme, edits(), changed, 6).feedDocument).toEqual(changed);
    });

    it('leaves a saved feed version alone until its sections change', () => {
        const version = hideFirst(opened().document);
        const dto = { ...theme, feedDocument: version as unknown as Record<string, unknown> };
        expect(themeEditorRequest(dto, edits(dto), opened(dto).document, 6)).not.toHaveProperty('feedDocument');
        const next = produce(opened(dto).document, (draft) => void (draft.sections[3].visible = true));
        expect(themeEditorRequest(dto, edits(dto), next, 6).feedDocument).toEqual(next);
    });

    it('takes removed items out of the one-page invitation and changes nothing else there', () => {
        const dto = adminTheme(stored, {
            design: SAMPLE_THEME as unknown as Record<string, unknown>,
            document: SAMPLE_DOCUMENT as unknown as Record<string, unknown>,
        });
        const design: ThemeDesign = { ...SAMPLE_THEME, elements: [], frames: [], transitions: [] };
        const sent = themeEditorRequest(dto, { ...edits(dto), design }, opened(dto).document, 1).document as unknown as InvitationDocument;
        expect(JSON.stringify(sent)).not.toMatch(/el-leaf|tr-wave|fr-oval/);
        const types = (document: InvitationDocument) => document.sections.map((section) => section.type);
        expect(types(sent)).toEqual(types(SAMPLE_DOCUMENT));
        const untouched = SAMPLE_DOCUMENT.sections.findIndex((section) => section.type === 'locations');
        expect(sent.sections[untouched]).toEqual(SAMPLE_DOCUMENT.sections[untouched]);
    });
});

describe('the held card', () => {
    it('is the stored one until changed, one field at a time', () => {
        const card = { color: '#AABBCC', imageId: 'card' };
        expect(heldCard({}, card)).toBe(card);
        const held = produce({} as Record<string, unknown>, holdCard({ color: '#000000' }, card));
        expect(heldCard(held, card)).toEqual({ color: '#000000', imageId: 'card' });
        expect(heldCard(produce(held, holdCard({ imageId: null }, card)), card)).toEqual({ color: '#000000', imageId: null });
    });
});

describe('unusedThemeFiles', () => {
    it('keeps every image the saved theme still names', () => {
        const feedDocument = { sections: [{ style: { background: { image: { source: 'media', mediaId: 'feed' } } } }] };
        const saved = { ...theme, design: { art: { main: { image: { mediaId: 'art' } } } }, document: { a: { mediaId: 'page' } }, feedDocument };
        expect(unusedThemeFiles(['art', 'page', 'feed', 'og', 'card', 'p1', 'gone'], saved)).toEqual(['gone']);
    });
});
