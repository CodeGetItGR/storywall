'use client';

import { PrintCanvasSvg } from '@/components/printDesigns/canvas/PrintCanvasSvg';
import type { LoadedPrintFonts } from '@/hooks/usePrintFonts';
import { usePrintPreviewOps } from '@/hooks/usePrintPreviewOps';
import type { ResolveContext } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import type { EventColors } from '@/lib/printDesigns/palettes';
import type { PhotoInfo } from '@/lib/printDesigns/photoGeometry';
import { printSize } from '@/lib/printDesigns/printSpecs';

type Props = {
    doc: PrintDesignDocument;
    fonts: LoadedPrintFonts;
    eventColors: EventColors;
    photos: Readonly<Record<string, PhotoInfo>>;
    photoUrls: Readonly<Record<string, string>>;
    resolve: ResolveContext;
    label: string;
    className?: string;
};

// A design drawn at any size: thumbnails, template tiles and the stories.
export function PrintTemplatePreview({ doc, fonts, eventColors, photos, photoUrls, resolve, label, className }: Props) {
    const ops = usePrintPreviewOps(doc, { fonts, eventColors, photos, resolve });
    return <PrintCanvasSvg ops={ops} spec={printSize(doc.size)} photoUrls={photoUrls} label={label} className={className} />;
}
