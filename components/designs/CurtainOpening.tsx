'use client';

import './design.css';

import { Dust } from '@/components/designs/Dust';
import { useCurtain } from '@/hooks/useCurtain';
import { cssUrl } from '@/lib/designs/styles';
import { cn } from '@/lib/utils';

type CurtainOpeningProps = {
    // Its pictures' addresses: the left half, which the right one mirrors, and what hangs along the top.
    curtain: string;
    trim?: string;
    lang: 'el' | 'en';
    // What a screen reader calls it: the event's title. Its line is read as the button's.
    title: string;
    // The design's own line.
    text?: string;
    // The app's words.
    hint: string;
    skip: string;
    // Movement is off: it fades and doesn't slide.
    still: boolean;
    // The cover behind it has gold specks, so they rise in front of it too.
    dust?: boolean;
    // The guest opened it or left it out: what is behind it may come in.
    onOpen: () => void;
    // It is over, and the page takes it away.
    onEnd: () => void;
};

// A design's curtain over the whole screen, which the guest taps to come in. It has the design's colours and fonts from the
// element around it (lookVars).
export function CurtainOpening({ curtain, trim, lang, title, text, hint, skip, still, dust, onOpen, onEnd }: CurtainOpeningProps) {
    const { dialog, stage, hasKeys, onKeyDown, open, end } = useCurtain({ curtain, trim, still, onOpen, onEnd });
    const half = { backgroundImage: cssUrl(curtain) };
    return (
        <dialog
            ref={dialog}
            lang={lang}
            aria-label={title}
            className={cn('dz_curtain', still && 'dz_still')}
            data-open={stage === 'opening' ? '' : undefined}
            data-keys={hasKeys ? '' : undefined}
            onKeyDown={onKeyDown}
            onClose={end}
        >
            {stage !== 'loading' && (
                <>
                    {/* The curtain: a tap anywhere opens it */}
                    <button type="button" autoFocus className="dz_curtain-tap" onClick={open}>
                        <span className="dz_curtain-half" style={half} />
                        <span className="dz_curtain-half" style={half} />
                        <span className="dz_curtain-plate">
                            {text ?? hint}
                            {text && (
                                <>
                                    {' '}
                                    <span className="dz_curtain-hint">{hint}</span>
                                </>
                            )}
                        </span>
                    </button>

                    {/* What hangs along the top */}
                    {trim && <div className="dz_curtain-trim" style={{ backgroundImage: cssUrl(trim) }} />}
                    {dust && <Dust section="cover" />}

                    {/* Skip */}
                    <button type="button" className="dz_curtain-skip" onClick={end}>
                        {skip}
                    </button>
                </>
            )}
        </dialog>
    );
}
