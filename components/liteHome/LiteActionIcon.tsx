import { Check, Download, type LucideIcon, QrCode, Share2, Sparkles } from 'lucide-react';

import { WashCardIcon } from '@/components/ui/WashCardIcon';
import type { LiteQuickActionKey } from '@/hooks/useLiteHome';

// A lite quick action's icon, drawn like the feed's (FeedActionIcon). Decoration only: the label under it names the
// action. done swaps the sign for a check (the link was copied).
export function LiteActionIcon({ action, done = false }: { action: LiteQuickActionKey; done?: boolean }) {
    const { icon, wash, ink } = ICONS[action];
    return <WashCardIcon icon={done ? Check : icon} wash={wash} ink={ink} />;
}

const ICONS: Record<LiteQuickActionKey, { icon: LucideIcon; wash: string; ink: string }> = {
    qr: { icon: QrCode, wash: 'bg-status-violet-wash', ink: 'text-status-violet' },
    share: { icon: Share2, wash: 'bg-status-info-wash', ink: 'text-status-info' },
    download: { icon: Download, wash: 'bg-status-good-wash', ink: 'text-status-good' },
    upgrade: { icon: Sparkles, wash: 'bg-status-warn-wash', ink: 'text-status-warn' },
};
