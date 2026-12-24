'use client';

import { createContext, useContext } from 'react';

import type { DefaultLook } from '@/lib/defaultLook';

// The default look on the invitation's cover (KAN-346). Each page draws its cover through its own function, so the top
// hands the look here, as with the theme's frame (useFeedCoverFrameContext). Null: the cover's usual look.
export const DefaultLookContext = createContext<DefaultLook | null>(null);

export function useDefaultLookContext(): DefaultLook | null {
    return useContext(DefaultLookContext);
}
