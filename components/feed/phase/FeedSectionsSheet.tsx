'use client';

import { X } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback, useId, useRef } from 'react';

import { AppLink } from '@/components/ui/AppLink';
import { Modal } from '@/components/ui/modal';
import type { FeedSheetLink } from '@/hooks/useFeedSheetLinks';
import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationSection } from '@/lib/invitation/sections';

import { FeedSectionList } from './FeedSectionList';

type FeedSectionsSheetProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    sections: readonly InvitationSection[];
    eventType: EventTypeConvention;
    onSelect: (section: InvitationSection) => void;
    // The tab bar's other items, under the sections, and the Event menu or Tools as their own group.
    links: readonly FeedSheetLink[];
    tools: readonly FeedSheetLink[];
    toolsLabel: string;
};

// KAN-320: ☰ lists every section in the host's order, then the tab bar's items the bar has no room for.
export function FeedSectionsSheet({ open, onClose, title, sections, eventType, onSelect, links, tools, toolsLabel }: FeedSectionsSheetProps) {
    const t = useTranslations();
    const titleId = useId();
    const toolsId = useId();
    // Open on the title, not Close: no focus ring on the X until a keyboard user tabs to it.
    const titleRef = useRef<HTMLHeadingElement>(null);

    return (
        <Modal open={open} onClose={onClose} variant="sheet" labelledBy={titleId} showCloseButton={false} initialFocus={titleRef}>
            {/* Header: stays while the rows scroll */}
            <div className="flex shrink-0 items-center justify-between gap-3 pt-5 pr-3 pb-1 pl-5 font-sans">
                <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-base font-semibold text-ink outline-none">
                    {title}
                </h2>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('FeedPage.close')}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-(--marketing-focus-ring)"
                >
                    <X className="size-5" aria-hidden="true" />
                </button>
            </div>

            <Modal.Body className="overscroll-contain px-2 pt-1 pb-4 font-sans">
                {/* Sections */}
                <FeedSectionList sections={sections} eventType={eventType} onSelect={onSelect} />

                {/* The tab bar's other items */}
                {links.length > 0 && (
                    <ul className={sections.length > 0 ? 'mt-2 flex flex-col border-t border-border pt-2' : 'flex flex-col'}>
                        {links.map((link) => (
                            <li key={link.key}>
                                <SheetLink link={link} onDone={onClose} />
                            </li>
                        ))}
                    </ul>
                )}

                {/* Event menu or Tools */}
                {tools.length > 0 && (
                    <section
                        aria-labelledby={toolsId}
                        className={sections.length > 0 || links.length > 0 ? 'mt-2 border-t border-border pt-3' : 'pt-1'}
                    >
                        <h3 id={toolsId} className="px-3 pb-1 text-xs font-semibold text-ink-muted">
                            {toolsLabel}
                        </h3>
                        <ul className="flex flex-col">
                            {tools.map((link) => (
                                <li key={link.key}>
                                    <SheetLink link={link} onDone={onClose} />
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </Modal.Body>
        </Modal>
    );
}

const LINK_ROW =
    'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink focus-ring transition-colors hover:bg-surface-muted';

// A row: a link to its page, or a button that does its action and closes the sheet.
function SheetLink({ link, onDone }: { link: FeedSheetLink; onDone: () => void }) {
    const Icon = link.icon;
    const select = useCallback(() => {
        onDone();
        if ('onSelect' in link) link.onSelect();
    }, [link, onDone]);
    const content = (
        <>
            {typeof Icon === 'string' ? (
                <Image src={Icon} alt={link.label} width={26} height={26} className="size-6.5 shrink-0" unoptimized />
            ) : (
                <span className="flex size-6.5 shrink-0 items-center justify-center">
                    <Icon className="size-5.5 text-ink-muted" aria-hidden="true" />
                </span>
            )}
            <span className="min-w-0 flex-1 truncate">{link.label}</span>
        </>
    );
    if ('href' in link) {
        return (
            <AppLink href={link.href} className={LINK_ROW} onClick={onDone}>
                {content}
            </AppLink>
        );
    }
    return (
        <button type="button" className={LINK_ROW} onClick={select}>
            {content}
        </button>
    );
}
