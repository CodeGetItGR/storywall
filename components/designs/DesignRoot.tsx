import './design.css';

import { type CSSProperties, type ReactNode, useMemo, useRef } from 'react';

import { useDesignRuntime } from '@/hooks/useDesignRuntime';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import type { DesignPack } from '@/lib/designs/format';
import { designCss, frameClass, lookVars, pictureVars } from '@/lib/designs/styles';
import { cn } from '@/lib/utils';

type DesignRootProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    // Of its words. The page around it can be in another one.
    lang: 'el' | 'en';
    // The fonts' CSS names: the design's, or the pair the host picked.
    titleFont: string;
    bodyFont: string;
    still: boolean;
    editing: boolean;
    // Nothing appears yet: the guest hasn't opened the curtain.
    waiting?: boolean;
    children: ReactNode;
};

// The outer element of a design: its styles, its fonts and everything in it that moves.
export function DesignRoot({ lang, titleFont, bodyFont, still, editing, waiting = false, children, ...latest }: DesignRootProps) {
    const { pack, urls } = useDrawnVersion(latest.pack, latest.urls);
    const root = useRef<HTMLDivElement>(null);
    const { onClick, onKeyDown, onFocus } = useDesignRuntime({ root, still, editing, waiting });
    const css = useMemo(() => designCss(pack), [pack]);
    const style = {
        // A picture that isn't there yet is "none": a style with a missing variable is dropped whole, its plain colour too
        ...Object.fromEntries(Object.values(pack.pictures).map(({ number }) => [`--p${number}`, 'none'])),
        ...pictureVars(pack, urls, 'root'),
        ...lookVars(pack, titleFont, bodyFont),
    } as CSSProperties;

    return (
        <div lang={lang} className={cn('dz_frame', frameClass(pack.id), still && 'dz_still')}>
            <style>{css}</style>
            {/* What hangs out of the design ends here */}
            <div className="dz_cut">
                {/* Taps on figures, and the keyboard in a row that scrolls; each one is a button or can be focused itself */}
                <div ref={root} className="dz_root" style={style} onClick={onClick} onKeyDown={onKeyDown} onFocus={onFocus}>
                    {children}
                </div>
            </div>
            {/* Where stars fly (runtime/stars.ts) */}
            <div className="dz_sky" />
        </div>
    );
}
