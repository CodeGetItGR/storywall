import './design.css';

import { type CSSProperties, type ReactNode, useMemo, useRef } from 'react';

import { useDesignRuntime } from '@/hooks/useDesignRuntime';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import type { DesignPack } from '@/lib/designs/format';
import { designCss, frameClass, pictureVars } from '@/lib/designs/styles';
import { cn } from '@/lib/utils';

type DesignRootProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    // The fonts' CSS names: the design's, or the pair the host picked.
    titleFont: string;
    bodyFont: string;
    still: boolean;
    editing: boolean;
    children: ReactNode;
};

// The outer element of a design: its styles, its fonts and everything in it that moves.
export function DesignRoot({ titleFont, bodyFont, still, editing, children, ...latest }: DesignRootProps) {
    const { pack, urls } = useDrawnVersion(latest.pack, latest.urls);
    const root = useRef<HTMLDivElement>(null);
    const { onClick, onKeyDown } = useDesignRuntime({ root, still, editing });
    const css = useMemo(() => designCss(pack), [pack]);
    const { colors } = pack;
    const style = {
        // A picture that isn't there yet is "none": a style with a missing variable is dropped whole, its plain colour too
        ...Object.fromEntries(Object.values(pack.pictures).map(({ number }) => [`--p${number}`, 'none'])),
        ...pictureVars(pack, urls, 'root'),
        '--title-font': titleFont,
        '--body-font': bodyFont,
        '--dz-text': colors.text,
        '--dz-primary': colors.primary,
        '--dz-secondary': colors.secondary,
        '--dz-button-bg': colors.buttonBg,
        '--dz-button-text': colors.buttonText,
    } as CSSProperties;

    return (
        <div className={cn('dz_frame', frameClass(pack.id), still && 'dz_still')}>
            <style>{css}</style>
            {/* Taps on figures and keys in a row that scrolls; each one is a button or can be focused itself */}
            <div ref={root} className="dz_root" style={style} onClick={onClick} onKeyDown={onKeyDown}>
                {children}
            </div>
        </div>
    );
}
