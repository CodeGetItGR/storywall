import { Bold, ChevronDown, Italic, Plus, Trash2 } from 'lucide-react';

import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { EDITOR } from '@/lib/site/motion/invitation';
import { cn } from '@/lib/utils';

// The lettering of each style, with fonts every device has.
const LETTERING = [
    "[font-family:'Courier_New',monospace]",
    '[font-family:Georgia,serif]',
    "[font-family:'Segoe_Script','Brush_Script_MT',cursive]",
    '[font-family:Didot,"Bodoni_MT",Georgia,serif] font-bold',
    '[font-family:Palatino,"Palatino_Linotype",serif] font-bold',
];
const CALLIGRAPHIC = 2;
const PICKED = 1;
const LINE = 'h-[2.6cqw] w-px bg-white/15';

// The editor's dark panels: how the names are written, and the tools for a text. Part of a picture.
export function EditorTools({ t }: { t: InvitationText }) {
    return (
        <div aria-hidden="true" className="text-white">
            {/* Lettering */}
            <div className="absolute top-[12.2cqw] left-[8.4cqw] w-[17.2cqw] rounded-[1cqw] bg-[#2f2e33] p-[1.1cqw] shadow-[0_2cqw_4cqw_-1cqw_rgba(0,0,0,.45)]">
                <p className="text-[1.2cqw] leading-none font-semibold">{t('features.editor.style')}</p>
                {LETTERING.map((lettering, index) => (
                    <div className="relative mt-[.7cqw] px-[.6cqw] py-[.5cqw]" key={lettering}>
                        <p className="text-[.9cqw] leading-none text-white/50 uppercase">
                            {index === CALLIGRAPHIC ? t('features.editor.calligraphic') : t('features.editor.styleName', { number: index + 1 })}
                        </p>
                        <p className={cn('mt-[.3cqw] truncate text-[1.6cqw] leading-[1.1]', lettering)}>{t('features.editor.couple')}</p>
                        <p className="mt-[.2cqw] text-[.95cqw] leading-none text-white/70">{t('features.editor.date')}</p>
                        {index === PICKED && (
                            <>
                                <Loop className="absolute inset-0 rounded-[.7cqw] border border-white/30 bg-white/12" move={EDITOR.pickedStyle} />
                                <Loop
                                    className="absolute top-1/2 left-1/2 -mt-[1.3cqw] -ml-[1.3cqw] size-[2.6cqw] rounded-full border-2 border-white bg-white/45"
                                    move={EDITOR.tapStyle}
                                />
                            </>
                        )}
                    </div>
                ))}
            </div>
            {/* Tools */}
            <div className="absolute top-[38.3cqw] left-[4.2cqw] flex h-[5.6cqw] w-[36.9cqw] items-center justify-between rounded-[1.2cqw] bg-[#2f2e33] px-[1.6cqw] text-[1.7cqw] leading-none shadow-[0_2cqw_4cqw_-1cqw_rgba(0,0,0,.45)] [&>svg]:size-[2cqw]">
                <Plus />
                <span className={LINE} />
                <span className="flex items-center gap-[.5cqw] text-white/60">
                    {t('features.editor.style')}
                    <ChevronDown className="size-[1.6cqw]" />
                </span>
                <span className="rounded-[.7cqw] bg-white/8 px-[1.2cqw] py-[1.1cqw]">18</span>
                <span className="size-[2.8cqw] rounded-full border-[.35cqw] border-white bg-[#d8c8ac]" />
                <Bold />
                <Italic />
                <span className={LINE} />
                <Trash2 className="text-[#f08a86]" />
            </div>
        </div>
    );
}
