'use client';

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';

import { fitStage, STAGE_MARGIN, stageEdges, type StageFocus } from '@/lib/invitationSetup/stage';

// Makes a piece of the invitation small enough for the setup wizard's picture, as the piece and the screen change.
// One that still doesn't fit scrolls. focus: where it starts then; a number is one of its sections. smallest: how small it
// may get.
export function useInvitationSetupFit(focus: StageFocus, smallest?: number) {
    const room = useRef<HTMLElement | null>(null);
    const piece = useRef<HTMLElement | null>(null);
    const [size, setSize] = useState({ content: 0, width: 0, room: 0, roomWidth: 0, starts: [] as number[] });

    const watch = useCallback((element: HTMLElement | null) => {
        if (!element) return;
        const measure = () => {
            // The sizes before it is made smaller: a transform doesn't change them.
            const next = {
                content: piece.current?.offsetHeight ?? 0,
                width: piece.current?.offsetWidth ?? 0,
                room: room.current?.clientHeight ?? 0,
                roomWidth: room.current?.clientWidth ?? 0,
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
    const fit = fitStage(size.content, size.room - 2 * STAGE_MARGIN, typeof focus === 'number' ? (size.starts[focus] ?? 0) : focus, smallest);
    const edges = stageEdges(size, fit);
    const style = {
        transform: `translateY(${STAGE_MARGIN + fit.top}px) scale(${fit.scale})`,
        transformOrigin: 'top center',
        '--setup-above': `${edges.above}px`,
        '--setup-below': `${edges.below}px`,
        '--setup-side': `${edges.side}px`,
    } as CSSProperties;
    // As tall as the piece looks: a transform leaves the space it takes as it was.
    const box: CSSProperties = { height: edges.height };

    useEffect(() => {
        if (room.current) room.current.scrollTop = fit.scroll;
    }, [fit.scroll]);

    return { roomRef, pieceRef, style, box, scrolls: edges.height > size.room + 1 };
}
