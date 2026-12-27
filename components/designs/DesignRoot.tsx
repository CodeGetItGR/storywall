import './design.css';

import { type CSSProperties, type ReactNode, useMemo, useRef } from 'react';

import { useDesignRuntime } from '@/hooks/useDesignRuntime';
import type { DesignPack } from '@/lib/designs/format';
import { designCss, pictureVars } from '@/lib/designs/styles';
import { cn } from '@/lib/utils';

type DesignRootProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    // The fonts' CSS names: the design's, or the pair the host picked.
    titleFont: string;
    bodyFont: string;
    still: boolean;
    editing: boolean;
    // The sections drawn, so new ones are watched too.
    contents: string;
    children: ReactNode;
};

// The outer element of a design: its styles, its fonts and everything in it that moves.
export function DesignRoot({ pack, urls, titleFont, bodyFont, still, editing, contents, children }: DesignRootProps) {
    const root = useRef<HTMLDivElement>(null);
    const { onClick } = useDesignRuntime({ root, still, editing, contents });
    const css = useMemo(() => designCss(pack), [pack]);
    const { colors } = pack;
    const style = {
        ...pictureVars(pack, urls, 'root'),
        '--title-font': titleFont,
        '--body-font': bodyFont,
        '--dz-text': colors.text,
        '--dz-star-1': colors.primary,
        '--dz-star-2': colors.secondary,
        '--dz-star-3': colors.buttonBg,
    } as CSSProperties;

    return (
        <div className={cn('dz_frame', still && 'dz_still')}>
            <style>{css}</style>
            {/* Taps on figures; each one is a button of its own */}
            <div ref={root} className="dz_root" style={style} onClick={onClick}>
                {children}
            </div>
        </div>
    );
}
