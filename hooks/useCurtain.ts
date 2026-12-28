import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { loadPicture } from '@/lib/openings/loadPicture';
import { scrollAppToTop } from '@/lib/scrollContainer';

// A curtain whose pictures aren't here by then is left out, so it never stands between a guest and the page.
const WAIT_MS = 2000;
// As long as its styles take (design.css): the two halves on their way out, or a fade with movement off.
const SLIDE_MS = 1700;
const FADE_MS = 400;

type CurtainOptions = {
    curtain: string;
    trim?: string;
    still: boolean;
    onOpen: () => void;
    onEnd: () => void;
};

// A curtain from its pictures to its end. It tells the page once that it opens and once that it is over, in this order,
// however it ends: a tap, Skip, the browser's own way to close a modal, or pictures that don't come.
export function useCurtain({ curtain, trim, still, onOpen, onEnd }: CurtainOptions) {
    const dialog = useRef<HTMLDialogElement>(null);
    // loading: nothing of it shows yet. closed: it waits for the guest. opening: it is on its way out.
    const [stage, setStage] = useState<'loading' | 'closed' | 'opening'>('loading');
    // Whether a key has been pressed: the focus it has from the start shows no ring.
    const [hasKeys, setHasKeys] = useState(false);
    const told = useRef({ open: false, end: false });

    const startPage = () => {
        if (told.current.open) return;
        told.current.open = true;
        // Also after a reload further down.
        scrollAppToTop();
        onOpen();
    };
    const end = () => {
        if (told.current.end) return;
        told.current.end = true;
        startPage();
        onEnd();
    };
    const open = () => {
        if (stage !== 'closed') return;
        setStage('opening');
        startPage();
    };

    // The browser's own modal: nothing behind it can be reached or read out, and Escape closes it. Before the first paint,
    // or the page would show for a moment.
    useLayoutEffect(() => {
        if (!dialog.current?.open) dialog.current?.showModal();
        // The page has no scrollbar until the tap. Where that one takes room, the room stays, or everything would jump to the
        // side when it is back.
        const { style, clientWidth } = document.documentElement;
        if (window.innerWidth <= clientWidth) return;
        style.scrollbarGutter = 'stable';
        return () => {
            style.scrollbarGutter = '';
        };
    }, []);
    useBodyScrollLock(stage !== 'opening');

    const onReady = useEffectEvent(() => setStage('closed'));
    const onOver = useEffectEvent(end);
    useEffect(() => {
        let isSettled = false;
        const settle = (tell: () => void) => () => {
            if (isSettled) return;
            isSettled = true;
            clearTimeout(timer);
            tell();
        };
        const timer = setTimeout(
            settle(() => onOver()),
            WAIT_MS,
        );
        Promise.all([curtain, ...(trim ? [trim] : [])].map(loadPicture)).then(
            settle(() => onReady()),
            settle(() => onOver()),
        );
        return settle(() => {});
    }, [curtain, trim]);

    const isOpening = stage === 'opening';
    useEffect(() => {
        if (!isOpening) return;
        const timer = setTimeout(() => onOver(), still ? FADE_MS : SLIDE_MS);
        return () => clearTimeout(timer);
    }, [isOpening, still]);

    return { dialog, stage, hasKeys, onKeyDown: () => setHasKeys(true), open, end };
}
