'use client';

import { Check, ChevronLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SettingsHint } from '@/components/saveMyDate/editor/settings/SettingsControls';
import type { FeedReadyTexts } from '@/hooks/useFeedReadyTexts';
import type { InvitationReadyText } from '@/lib/invitation/readyTexts';
import { cn } from '@/lib/utils';

type FeedReadyTextsListProps = { readyTexts: FeedReadyTexts };

// The ready-made texts, each in full in the section's font (KAN-341). A tap puts it in the section at once; the list stays
// so the host can try another, and Undo brings the old text back.
export function FeedReadyTextsList({ readyTexts }: FeedReadyTextsListProps) {
    const t = useTranslations('FeedLayout.readyTexts');
    const tEditor = useTranslations('InvitationEditor');
    const tCommon = useTranslations('Common');
    const { texts, loading, failed, currentText, font, closeList, retry, pick } = readyTexts;

    return (
        <div className="flex flex-col gap-3">
            {/* Header */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={closeList}
                    className="flex min-h-9 items-center gap-1 rounded-lg pr-2 text-[13px] text-(--smd-editor-muted) transition-colors hover:text-(--smd-editor-text)"
                >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {tEditor('back')}
                </button>
                <h3 className="min-w-0 truncate text-[13px] font-bold text-(--smd-editor-text)">{t('title')}</h3>
            </div>

            {/* Loading */}
            {loading && <p className="text-[12px] text-(--smd-editor-muted)">{tCommon('loading')}</p>}

            {/* Error */}
            {!loading && failed && (
                <div className="flex flex-col items-start gap-2">
                    <SettingsHint tone="error">{t('loadFailed')}</SettingsHint>
                    <button
                        type="button"
                        onClick={retry}
                        className="min-h-9 rounded-lg bg-(--smd-editor-control) px-3 text-[13px] text-(--smd-editor-text) transition-colors hover:bg-white/10"
                    >
                        {tEditor('retry')}
                    </button>
                </div>
            )}

            {/* Texts */}
            {texts.length > 0 && (
                <ul className="flex flex-col gap-2">
                    {texts.map((text) => (
                        <li key={text.id}>
                            <FeedReadyTextRow text={text} font={font} current={text.body === currentText} onPick={pick} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

type FeedReadyTextRowProps = { text: InvitationReadyText; font: string; current: boolean; onPick: (text: InvitationReadyText) => void };

// One text, whole, with its line breaks. The one in the section now carries a check.
function FeedReadyTextRow({ text, font, current, onPick }: FeedReadyTextRowProps) {
    const pick = useCallback(() => onPick(text), [onPick, text]);

    return (
        <button
            type="button"
            onClick={pick}
            aria-pressed={current}
            className={cn(
                'flex w-full items-start gap-3 rounded-lg bg-(--smd-editor-control) p-3 text-left text-[14px] leading-snug text-(--smd-editor-text) transition-colors hover:bg-white/10',
                current && 'ring-1 ring-(--smd-editor-accent)',
            )}
        >
            <span className="min-w-0 flex-1 whitespace-pre-line" style={{ fontFamily: font }}>
                {text.body}
            </span>
            <Check className={cn('mt-0.5 h-4 w-4 shrink-0 text-(--smd-editor-accent)', !current && 'invisible')} aria-hidden="true" />
        </button>
    );
}
