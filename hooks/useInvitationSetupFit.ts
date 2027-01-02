'use client';

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { findStagePart, fitStage, partFocus, type SetupTyping, STAGE_MARGIN, stageEdges, type StageFocus } from '@/lib/invitationSetup/stage';

// Places a piece of the invitation in the setup wizard's picture, as the piece and the screen change. It is at its real
// size and scrolls when it doesn't fit. focus: where it starts then; a number is one of its sections. smallest: how small it
// may get instead (the cover). typing: while the phone keyboard is open it is at its real size, at the part being filled in.
export function useInvitationSetupFit(focus: StageFocus, smallest?: number, typing: SetupTyping | null = null) {
    const room = useRef<HTMLElement | null>(null);
    const piece = useRef<HTMLElement | null>(null);
    const part = typing?.part ?? null;
    const sought = useRef<string | null>(null);
    const [size, setSize] = useState({ content: 0, width: 0, room: 0, roomWidth: 0, starts: [] as number[], part: null as PartPlace | null });

    const measure = useCallback(() => {
        // The sizes before it is made smaller: a transform doesn't change them.
        const next = {
            content: piece.current?.offsetHeight ?? 0,
            width: piece.current?.offsetWidth ?? 0,
            room: room.current?.clientHeight ?? 0,
            roomWidth: room.current?.clientWidth ?? 0,
            starts: Array.from(piece.current?.querySelectorAll<HTMLElement>('[data-setup-section]') ?? [], (section) => section.offsetTop),
            part: sought.current && piece.current ? partPlace(piece.current, sought.current) : null,
        };
        setSize((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    }, []);

    const watch = useCallback(
        (element: HTMLElement | null) => {
            if (!element) return;
            const observer = new ResizeObserver(measure);
            observer.observe(element);
            measure();
            return () => observer.disconnect();
        },
        [measure],
    );

    useLayoutEffect(() => {
        sought.current = part;
        measure();
    }, [measure, part]);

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
    const inner = size.room - 2 * STAGE_MARGIN;
    const from = typing && size.part ? partFocus(size.part, inner) : typeof focus === 'number' ? (size.starts[focus] ?? 0) : focus;
    const fit = fitStage(size.content, inner, from, typing ? 1 : smallest);
    const edges = stageEdges(size, fit);
    const style = {
        transform: `translateY(${STAGE_MARGIN + fit.top}px) scale(${fit.scale})`,
        transformOrigin: 'top center',
        '--setup-scale': fit.scale,
        '--setup-above': `${edges.above}px`,
        '--setup-below': `${edges.below}px`,
        '--setup-side': `${edges.side}px`,
    } as CSSProperties;
    // As tall as the piece looks: a transform leaves the space it takes as it was.
    const box: CSSProperties = { height: edges.height };

    useEffect(() => {
        if (room.current) room.current.scrollTop = fit.scroll;
    }, [fit.scroll, fit.scale, part]);

    return { roomRef, pieceRef, style, box, scrolls: edges.height > size.room + 1 };
}

type PartPlace = { top: number; height: number };

// Where a part is in the piece, at the piece's real size: as drawn it may be smaller.
function partPlace(piece: HTMLElement, part: string): PartPlace | null {
    const found = findStagePart(piece, part);
    if (!found) return null;
    const whole = piece.getBoundingClientRect();
    const own = found.getBoundingClientRect();
    const scale = whole.width / piece.offsetWidth || 1;
    return { top: Math.round((own.top - whole.top) / scale), height: Math.round(own.height / scale) };
}
