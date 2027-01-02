'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { FeedAddElementChoices } from '@/components/feed/edit/FeedAddElementChoices';
import { FeedAddSectionRow } from '@/components/feed/edit/FeedAddSectionRow';
import { FeedPricedExtraRows } from '@/components/feed/edit/FeedPricedExtraRows';
import { FeedSectionPreviewDialog } from '@/components/feed/edit/FeedSectionPreviewDialog';
import { PricedExtrasTotal } from '@/components/feed/setup/PricedExtrasTotal';
import { Modal, type ModalFinalFocus } from '@/components/ui/modal';
import { useFeedSectionPreview } from '@/hooks/useFeedSectionPreview';
import type { usePricedExtras } from '@/hooks/usePricedExtras';
import type { FeedAddKind } from '@/lib/feedEditing';
import type { AddedElementKind } from '@/lib/invitation/addedElements';
import type { SectionType } from '@/lib/invitation/sections';

// One section the sheet lists: its name, and the live picture its eye opens.
export type FeedAddItem<T extends SectionType> = { type: T; name: string; picture: ReactNode };

type FeedAddSectionSheetProps<T extends SectionType> = {
    kind: FeedAddKind;
    open: boolean;
    items: readonly FeedAddItem<T>[];
    // The Premium tiles, or null when none show. Never in Feed mode.
    tiles: ReactNode | null;
    // The extras that cost more, after the tiles, while any is sold. Never in Feed mode.
    extras?: ReturnType<typeof usePricedExtras>;
    onAdd: (type: T) => void;
    // The spacer and link button, added to the end of the block above the "+" (KAN-336, KAN-337). Not in Feed mode.
    elementKinds?: readonly AddedElementKind[];
    onAddElement?: (kind: AddedElementKind) => void;
    // Where focus goes as the sheet closes: a new link's text, else back to the "+".
    finalFocus?: ModalFinalFocus;
    onClose: () => void;
};

const NO_KINDS: readonly AddedElementKind[] = [];
const NOTHING = () => {};
const GROUP_HEADING = 'text-[13px] font-semibold tracking-wide text-ink-muted uppercase';

// The feed's Add section sheet (spec item 11): the intro (not in Feed mode), the spacer and link button, the
// sections as a plain list, the tools as tiles, then the extras with a price.
export function FeedAddSectionSheet<T extends SectionType>({
    kind,
    open,
    items,
    tiles,
    extras,
    onAdd,
    elementKinds = NO_KINDS,
    onAddElement = NOTHING,
    finalFocus,
    onClose,
}: FeedAddSectionSheetProps<T>) {
    const t = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const preview = useFeedSectionPreview(items);
    const priced = extras && extras.items.length > 0 ? extras : null;

    return (
        <Modal open={open} onClose={onClose} variant="sheet" ariaLabel={t('sections.add')} closeLabel={t('close')} finalFocus={finalFocus}>
            <Modal.Body className="flex flex-col gap-4 px-5 pt-5 pb-8 text-sm text-ink">
                {/* Title */}
                <div className="flex flex-col gap-1 pr-10">
                    <h2 className="text-base font-semibold">{t('sections.add')}</h2>
                    {kind === 'invitation' && <p className="text-ink-muted">{tFeed('addIntro')}</p>}
                </div>

                {/* Spacer and link button */}
                <FeedAddElementChoices kinds={elementKinds} onAdd={onAddElement} />

                {/* Sections */}
                {items.length > 0 && (
                    <ul className="flex flex-col">
                        {items.map((item) => (
                            <FeedAddSectionRow key={item.type} type={item.type} name={item.name} onAdd={onAdd} onPreview={preview.open} />
                        ))}
                    </ul>
                )}

                {/* Tools: no heading while the extras with a price have theirs, which would call these paid too */}
                {tiles && (
                    <section className="flex flex-col gap-3 pt-2">
                        {!priced && <h3 className={GROUP_HEADING}>{tFeed('premium')}</h3>}
                        {tiles}
                    </section>
                )}

                {/* Extras with a price */}
                {priced && (
                    <section className="flex flex-col gap-3 pt-2">
                        <h3 className={GROUP_HEADING}>{priced.heading}</h3>
                        <div>
                            <FeedPricedExtraRows items={priced.items} onPick={priced.onPick} />
                            <PricedExtrasTotal total={priced.total} />
                        </div>
                    </section>
                )}

                {/* Nothing left */}
                {items.length === 0 && !tiles && !priced && <p className="text-ink-muted">{t('sections.nothingToAdd')}</p>}
            </Modal.Body>

            {/* Preview popup */}
            <FeedSectionPreviewDialog name={preview.current?.name ?? ''} picture={preview.current?.picture ?? null} onClose={preview.close} />
        </Modal>
    );
}
