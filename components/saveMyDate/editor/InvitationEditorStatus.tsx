'use client';

import './editor.css';

import { useTranslations } from 'next-intl';

import { LoadingState } from '@/components/ui/LoadingState';
import { cn } from '@/lib/utils';

// The page's light colours instead of the editor's dark ones, where what loads is light.
type Light = { light?: boolean };

// While a draft loads or starts.
export function InvitationEditorLoading({ light = false }: Light) {
    const t = useTranslations('Common');

    return (
        <div className={cn('smd-editor flex h-full items-center justify-center bg-(--smd-editor-panel)', light && 'smd-editor-sheet')}>
            <LoadingState size="md" className="text-(--smd-editor-muted)" label={<span className="sr-only">{t('loading')}</span>} />
        </div>
    );
}

type InvitationEditorErrorProps = Light & { onRetry: () => void; subject?: 'invitation' | 'theme' };

// The draft (or an admin's theme) couldn't be loaded or started.
export function InvitationEditorError({ onRetry, subject = 'invitation', light = false }: InvitationEditorErrorProps) {
    const t = useTranslations('InvitationEditor');

    return (
        <div
            role="alert"
            className={cn(
                'smd-editor flex h-full flex-col items-center justify-center gap-4 bg-(--smd-editor-panel) px-6 text-center text-(--smd-editor-text)',
                light && 'smd-editor-sheet',
            )}
        >
            <p className="text-sm font-medium">{subject === 'theme' ? t('themeLoadFailed') : t('loadFailed')}</p>
            <button
                type="button"
                onClick={onRetry}
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-dark"
            >
                {t('retry')}
            </button>
        </div>
    );
}
