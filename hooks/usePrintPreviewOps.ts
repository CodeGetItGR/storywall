'use client';

import { useMemo } from 'react';

import type { LoadedPrintFonts } from '@/hooks/usePrintFonts';
import type { ResolveContext } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import type { EventColors } from '@/lib/printDesigns/palettes';
import { resolvePalette } from '@/lib/printDesigns/palettes';
import type { PhotoInfo } from '@/lib/printDesigns/photoGeometry';
import { drawItems, type DrawOp } from '@/lib/printDesigns/render/drawList';

// The draw list for a preview: placeholders on, so empty photo frames show.
export function usePrintPreviewOps(
    doc: PrintDesignDocument,
    input: {
        fonts: LoadedPrintFonts;
        eventColors: EventColors;
        photos: Readonly<Record<string, PhotoInfo>>;
        resolve: ResolveContext;
        eachIndex?: number;
    },
): DrawOp[] {
    const { fonts, eventColors, photos, resolve, eachIndex } = input;
    return useMemo(
        () =>
            drawItems(doc, {
                palette: resolvePalette(doc.palette, eventColors),
                fonts: fonts.metrics,
                photos,
                resolve,
                eachIndex,
                placeholders: true,
            }),
        [doc, fonts.metrics, eventColors, photos, resolve, eachIndex],
    );
}
