// components/manage/nav/manageNavIcons.ts
import { CalendarDays, CreditCard, Gift, LayoutDashboard, type LucideIcon, Palette, Settings, Store, Ticket, Trash2, Users } from 'lucide-react';

import type { ManageNavKey } from '@/lib/manageSections';

// Invitations & QR codes, Vendors and Schedule keep the icons they have in the event and Tools menus.
export const manageNavIcons: Record<ManageNavKey, LucideIcon> = {
    overview: LayoutDashboard,
    settings: Settings,
    schedule: CalendarDays,
    theme: Palette,
    billing: CreditCard,
    gift: Gift,
    rsvp: Users,
    invitationsQr: Ticket,
    members: Users,
    vendors: Store,
    danger: Trash2,
};
