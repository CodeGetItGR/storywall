'use client';

import { useCallback, useState } from 'react';

import { useLandingMobileMenu } from '@/hooks/useLandingMobileMenu';

// The phone menu and the list of products inside it, which starts closed.
export function useSiteMobileMenu() {
    const menu = useLandingMobileMenu();
    const [showsProducts, setShowsProducts] = useState(false);
    const toggleProducts = useCallback(() => setShowsProducts((value) => !value), []);

    return { ...menu, showsProducts, toggleProducts };
}
