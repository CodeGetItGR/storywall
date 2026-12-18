'use client';

import { useEffect } from 'react';

import { TOUCH_SCREEN, typesOnPage } from '@/lib/pageTyping';

// On phones and tablets an open settings sheet closes as soon as the host starts typing on the page, so the keyboard
// and the sheet don't cover what is being typed (KAN-329).
export function useCloseSheetOnPageTyping(open: boolean, onClose: () => void) {
    useEffect(() => {
        if (!open) return;
        const onFocusIn = (event: FocusEvent) => {
            if (typesOnPage(event.target) && window.matchMedia(TOUCH_SCREEN).matches) onClose();
        };
        document.addEventListener('focusin', onFocusIn);
        return () => document.removeEventListener('focusin', onFocusIn);
    }, [open, onClose]);
}
