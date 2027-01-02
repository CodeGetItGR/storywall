'use client';

import { useEffect, useState } from 'react';

import { fontFile, type FontMetrics, type FontWeight, metricsFromBytes, svgFontFamily } from '@/lib/printDesigns/fonts';
import { FONT_KEYS, type FontKey } from '@/lib/printDesigns/keys';

export type LoadedPrintFonts = {
    metrics: Partial<Record<FontKey, Record<FontWeight, FontMetrics>>>;
    bytes: (key: FontKey, weight: FontWeight) => Uint8Array | undefined;
    ready: boolean;
};

const cache = new Map<string, Promise<{ bytes: Uint8Array; metrics: FontMetrics }>>();

function loadFace(key: FontKey, weight: FontWeight) {
    const url = fontFile(key, weight);
    const face = svgFontFamily(key, weight);
    let entry = cache.get(face);
    if (!entry) {
        entry = fetch(url)
            .then((res) => {
                if (!res.ok) throw new Error(`print font ${url}: ${res.status}`);
                return res.arrayBuffer();
            })
            .then(async (buffer) => {
                const bytes = new Uint8Array(buffer);
                document.fonts.add(await new FontFace(face, buffer).load());
                return { bytes, metrics: await metricsFromBytes(bytes) };
            });
        // A failed font can load on the next visit.
        entry.catch(() => cache.delete(face));
        cache.set(face, entry);
    }
    return entry;
}

// Loads the print fonts once per page: bytes for the PDF, metrics for layout, FontFaces for the SVG.
export function usePrintFonts(keys: readonly FontKey[] = FONT_KEYS): LoadedPrintFonts {
    const [loaded, setLoaded] = useState<{ metrics: LoadedPrintFonts['metrics']; bytes: Map<string, Uint8Array> }>({ metrics: {}, bytes: new Map() });
    const [ready, setReady] = useState(false);
    const signature = keys.join(',');

    useEffect(() => {
        let alive = true;
        const wanted = signature.split(',') as FontKey[];
        const families = wanted.map(async (key) => ({ key, regular: await loadFace(key, 'regular'), bold: await loadFace(key, 'bold') }));
        Promise.allSettled(families).then((results) => {
            if (!alive) return;
            const metrics: LoadedPrintFonts['metrics'] = {};
            const bytes = new Map<string, Uint8Array>();
            for (const result of results) {
                // A family that didn't load is left out; its texts are drawn in the default font.
                if (result.status === 'rejected') continue;
                const { key, regular, bold } = result.value;
                metrics[key] = { regular: regular.metrics, bold: bold.metrics };
                bytes.set(`${key}:regular`, regular.bytes);
                bytes.set(`${key}:bold`, bold.bytes);
            }
            setLoaded({ metrics, bytes });
            setReady(true);
        });
        return () => {
            alive = false;
        };
    }, [signature]);

    return { metrics: loaded.metrics, bytes: (key, weight) => loaded.bytes.get(`${key}:${weight}`), ready };
}
