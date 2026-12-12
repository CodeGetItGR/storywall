import { BriefcaseBusiness, Building2, Camera, ClipboardList, Flower2, Headphones, type LucideIcon, UtensilsCrossed, Video } from 'lucide-react';

import type { PartnerRole } from '@/lib/api/types';

// Each vendor type's icon. Headphones for music, so it doesn't look like the playlist's note.
export const VENDOR_TYPE_ICONS: Record<PartnerRole, LucideIcon> = {
    PHOTOGRAPHER: Camera,
    VIDEOGRAPHER: Video,
    MUSIC: Headphones,
    DECORATION: Flower2,
    CATERING: UtensilsCrossed,
    VENUE: Building2,
    PLANNER: ClipboardList,
    OTHER: BriefcaseBusiness,
};
