'use client';

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';

import { fitStage, type StageFocus } from '@/lib/invitationSetup/stage';

// Makes a piece of the invitation small enough for the setup wizard's picture, as the piece and the screen change.
// One that still doesn't fit scrolls. focus: where it starts then; a number is one of its sections. smallest: how small it
// may get.
export function useInvitationSetupFit(focus: StageFocus, smallest?: number) {
    const room = useRef<HTMLElement | null>(null);
    const piece = useRef<HTMLElement | null>(null);
    const [size, setSize] = useState({ content: 0, room: 0, starts: [] as number[] });

    const watch = useCallback((element: HTMLElement | null) => {
        if (!element) return;
        const measure = () => {
            // The sizes before it is made smaller: a transform doesn't change them.
            const next = {
                content: piece.current?.offsetHeight ?? 0,
                room: room.current?.clientHeight ?? 0,
                starts: Array.from(piece.current?.querySelectorAll<HTMLElement>('[data-setup-section]') ?? [], (section) => section.offsetTop),
            };
            setSize((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
        };
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        measure();
        return () => observer.disconnect();
    }, []);

    const roomRef = useCallback(
        (element: HTMLElement | null) => {
            room.current = element;
            return watch(element);
        },
        [watch],
    );
    const pieceRef = useCallback(
        (element: HTMLElement | null) => {
            piece.current = element;
            return watch(element);
        },
        [watch],
    );
    const fit = fitStage(size.content, size.room, typeof focus === 'number' ? (size.starts[focus] ?? 0) : focus, smallest);
    const style: CSSProperties = { transform: `translateY(${fit.top}px) scale(${fit.scale})`, transformOrigin: 'top center' };
    // As tall as the piece looks: a transform leaves the space it takes as it was.
    const box: CSSProperties = { height: Math.max(size.room, size.content * fit.scale) };

    useEffect(() => {
        if (room.current) room.current.scrollTop = fit.scroll;
    }, [fit.scroll]);

    return { roomRef, pieceRef, style, box, scrolls: size.content * fit.scale > size.room + 1 };
}
