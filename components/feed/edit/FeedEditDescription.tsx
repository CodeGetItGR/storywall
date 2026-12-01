'use client';

import { Sparkles } from 'lucide-react';

import { FeedInlineField, type FeedInlineText } from '@/components/feed/edit/FeedInlineField';

// The event's Description in edit mode: drawn as on the feed (EventDescription), typed in place (KAN-279).
export function FeedEditDescription({ text }: { text: FeedInlineText }) {
    return (
        <section className="pt-2">
            <div className="px-4 py-4">
                <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </div>

                    {/* Text */}
                    <div className="min-w-0 flex-1">
                        {/* The look sits here, so the box the host types in takes it too */}
                        <div className="on-page text-[15px] leading-7 text-pretty text-ink-muted">
                            <FeedInlineField text={text} tag="p" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
