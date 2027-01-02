'use client';

import { Mail, Pencil, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

// A host's invitation with no blocks yet: what it is, and the way into edit mode. Hosts and co-hosts only.
export function EmptyInvitationCard({ onEdit }: { onEdit: () => void }) {
    const t = useTranslations('FeedPage');

    return (
        <div className="px-4 pt-8 pb-10">
            <div className="px-6 text-center">
                {/* Illustration */}
                <div role="img" aria-label={t('emptyInvitationAlt')} className="relative mx-auto flex h-24 w-24 items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-background shadow-[0_12px_34px_rgba(36,31,26,0.1)]" />
                    <div className="absolute top-3 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_20px_rgba(255,122,89,0.32)]">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-full text-primary-foreground bg-gradient-brand">
                        <Mail className="h-8 w-8" strokeWidth={1.8} aria-hidden="true" />
                    </div>
                </div>

                {/* Message */}
                <div className="on-page mt-6">
                    <h2 className="text-xl font-semibold text-ink">{t('emptyInvitationTitle')}</h2>
                    <p className="mx-auto mt-2 max-w-[18rem] text-sm leading-6 text-ink-muted">{t('emptyInvitationBody')}</p>
                </div>

                {/* Action */}
                <button
                    type="button"
                    onClick={onEdit}
                    className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_8px_20px_rgba(255,122,89,0.28)] transition-colors outline-none hover:bg-primary-dark focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    {t('emptyInvitationAction')}
                </button>
            </div>
        </div>
    );
}
