'use client';

import { ChevronDown, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { FeedPromptPresetButton } from '@/components/feed/prompt/FeedPromptPresetButton';
import type { FeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import { FEED_PROMPT_MAX_LENGTH } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type FeedPromptEditFormProps = { edit: FeedPromptEdit; draft: string };

// KAN-344: the photo prompt's text box, in place of its text and photo slot, with the ready-made prompts, Cancel and Save.
export function FeedPromptEditForm({ edit, draft }: FeedPromptEditFormProps) {
    const t = useTranslations('FeedLayout.readyTexts');
    const tEditor = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const tCommon = useTranslations('Common');
    const tPrompt = useTranslations('FeedSections.prompt');
    const { presets } = edit;

    return (
        <form onSubmit={edit.submit} className="flex flex-col gap-3 px-4 pb-4">
            {/* Text */}
            <textarea
                value={draft}
                onChange={edit.change}
                onKeyDown={edit.keyDown}
                readOnly={edit.saving}
                maxLength={FEED_PROMPT_MAX_LENGTH}
                rows={2}
                aria-label={tPrompt('question')}
                placeholder={tPrompt('question')}
                autoFocus
                className="w-full resize-none rounded-xl border border-border bg-white px-3 py-2 text-[15px] leading-relaxed text-ink focus-ring read-only:opacity-60"
            />

            {/* Ready-made texts */}
            {presets && (
                <div className="flex flex-col gap-1">
                    <button
                        type="button"
                        onClick={presets.toggleList}
                        aria-expanded={presets.listOpen}
                        className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-surface-muted px-3 text-left text-sm font-medium text-ink focus-ring"
                    >
                        {t('title')}
                        <ChevronDown className={cn('size-4 text-ink-muted transition-transform', presets.listOpen && 'rotate-180')} aria-hidden="true" />
                    </button>
                    {presets.listOpen && (
                        <div className="flex flex-col gap-1">
                            {/* Loading */}
                            {presets.loading && <p className="px-3 py-2 text-sm text-ink-muted">{tCommon('loading')}</p>}
                            {/* Error */}
                            {!presets.loading && presets.failed && (
                                <p className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm text-ink-muted">
                                    {t('loadFailed')}
                                    <button type="button" onClick={presets.retry} className="min-h-11 font-semibold text-ink underline">
                                        {tEditor('retry')}
                                    </button>
                                </p>
                            )}
                            {/* Prompts */}
                            {presets.texts.map((text) => (
                                <FeedPromptPresetButton key={text.id} text={text.body} onPick={edit.pick} />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Error */}
            {edit.failed && (
                <p role="alert" className="text-sm text-status-danger">
                    {tFeed('saveFailed')}
                </p>
            )}

            {/* Cancel and Save */}
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={edit.cancel}
                    disabled={edit.saving}
                    className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface-muted focus-ring disabled:opacity-60"
                >
                    {tEditor('cancel')}
                </button>
                <button
                    type="submit"
                    disabled={edit.saving}
                    aria-busy={edit.saving}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-(image:--logo) px-5 text-sm font-semibold text-white focus-ring disabled:opacity-60"
                >
                    {edit.saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {tEditor('save')}
                </button>
            </div>
        </form>
    );
}
