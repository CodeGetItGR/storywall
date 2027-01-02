'use client';

import { useCallback, useState } from 'react';

import { graduatesRowButtons } from '@/lib/feedGraduates';

// The buttons under a Graduation event's top (KAN-306): where the Graduates and gift buttons sit, and the Graduates
// sheet's open state. Edit mode draws no buttons, as the banner draws none.
export function useGraduatesRow({ graduateCount, gift, editing }: { graduateCount: number; gift: boolean; editing: boolean }) {
    const [sheetOpen, setSheetOpen] = useState(false);
    const openSheet = useCallback(() => setSheetOpen(true), []);
    const closeSheet = useCallback(() => setSheetOpen(false), []);
    const placement = editing ? { middle: [], below: [] } : graduatesRowButtons(graduateCount, gift);

    return { ...placement, sheetOpen, openSheet, closeSheet };
}
