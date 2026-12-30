'use client';

import type { ReactNode } from 'react';

import { useSitePrices } from '@/hooks/useSitePrices';
import { hasQrPlans } from '@/lib/site/qr';

// Its children lead to the plans section, so they are left out together with it: while nothing is on sale, and until
// the browser has the prices the server couldn't read.
export function QrPlansLink({ children }: { children: ReactNode }) {
    return hasQrPlans(useSitePrices()) ? children : null;
}
