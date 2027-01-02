import { type Draft, produce } from 'immer';

import type { AdminInvitationThemeDto, AdminInvitationThemeRequestDto } from '@/lib/adminInvitationThemes';
import { type InvitationDocument, upgradeInvitationDocument } from '@/lib/invitation/document';
import { sameDocument } from '@/lib/invitation/drafts';
import type { EditorHeld, ThemeShare } from '@/lib/invitation/editorStore';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { mediaIdsIn, removeThemeItemUses } from '@/lib/invitation/themeAssets';
import { themeContentRequest } from '@/lib/invitation/themeEditing';
import { readThemeFeed } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';

// What the admin's one theme editor changes besides the sections, and the one request that saves it all.

// The theme's card in the catalogue and in the hosts' picker.
export type ThemeCard = { color: string | null; imageId: string | null };

export type ThemeEdits = { design: ThemeDesign; share: ThemeShare; card: ThemeCard };

export function storedThemeEdits(dto: AdminInvitationThemeDto, design: ThemeDesign): ThemeEdits {
    return { design, share: { imageId: dto.ogImageAssetId }, card: { color: dto.cardColor, imageId: dto.cardThumbAssetId } };
}

// The card as edited: held in the editor store until Save, so undo covers it.
export function heldCard(held: EditorHeld, stored: ThemeCard): ThemeCard {
    return (held.card as ThemeCard | undefined) ?? stored;
}

export function holdCard(patch: Partial<ThemeCard>, stored: ThemeCard) {
    return (held: Draft<Record<string, unknown>>) => {
        held.card = { ...heldCard(held, stored), ...patch };
    };
}

// The theme's older one-page invitation, still the look of sections the feed version lacks: without the elements,
// frames and transitions the design no longer has. Untouched, it goes back exactly as stored.
function keptInvitation(dto: AdminInvitationThemeDto, design: ThemeDesign): Record<string, unknown> {
    const itemIds = ({ elements, frames, transitions }: Partial<ThemeDesign>) => [...(elements ?? []), ...(frames ?? []), ...(transitions ?? [])].map((item) => item.id);
    const kept = new Set(itemIds(design));
    const gone = itemIds(dto.design as Partial<ThemeDesign>).filter((id) => !kept.has(id));
    if (gone.length === 0) return dto.document;
    const next = produce(upgradeInvitationDocument(dto.document), (draft) => {
        for (const section of draft.sections) for (const id of gone) removeThemeItemUses(section, id);
    });
    return next as unknown as Record<string, unknown>;
}

// The feed version is sent only when the sections are not what the theme gives without it: a new colour alone leaves a
// theme without a feed version as it is, so its hosts' sections keep the look they had.
export function themeEditorRequest(
    dto: AdminInvitationThemeDto,
    { design, share, card }: ThemeEdits,
    feed: InvitationDocument,
    revision: number,
): AdminInvitationThemeRequestDto {
    const document = keptInvitation(dto, design);
    const request = {
        ...themeContentRequest(dto, { design, document: document as unknown as InvitationDocument, shareImageId: share.imageId }, revision),
        cardColor: card.color,
        cardThumbAssetId: card.imageId,
    };
    const unchanged = readThemeFeed({ ...dto, design: request.design, document }, themeFeedStart(dto.eventType)).layout.document;
    return sameDocument(unchanged, feed) ? request : { ...request, feedDocument: feed as unknown as Record<string, unknown> };
}

// The images taken out of the theme that the saved theme names nowhere: their files can go.
export function unusedThemeFiles(removed: Iterable<string>, saved: AdminInvitationThemeDto): string[] {
    const used = mediaIdsIn([saved.design, saved.document, saved.feedDocument, saved.productPhotos]);
    return [...removed].filter((id) => !used.has(id) && id !== saved.ogImageAssetId && id !== saved.cardThumbAssetId);
}
