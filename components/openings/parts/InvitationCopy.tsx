import { OpeningTitle } from '@/components/openings/parts/OpeningTitle';
import type { OpeningWords, Size } from '@/lib/openings/opening';
import { type OpeningLook, topStyle } from '@/lib/openings/openingLook';

type InvitationCopyProps = Pick<OpeningWords, 'title' | 'date'> & {
    look: OpeningLook;
    size: Size;
    // The middle of the title and the date, down the screen.
    middle: number;
};

// A light copy of the invitation's top: the theme's background, the title and the date. The envelope's card is one.
export function InvitationCopy({ look, size, middle, title, date }: InvitationCopyProps) {
    const box = { width: size.width - 40, height: size.height * 0.4 };

    return (
        <div className="absolute inset-0 overflow-hidden" style={topStyle(look, size.width)}>
            <div className="absolute inset-x-5 flex -translate-y-1/2 flex-col items-center gap-5" style={{ top: middle, color: look.text }}>
                <OpeningTitle title={title} stacked size={54} box={box} font={look.titleFont} />
                {date && (
                    <p className="text-center text-xl/tight tracking-wide" style={{ fontFamily: look.bodyFont }}>
                        {date}
                    </p>
                )}
            </div>
        </div>
    );
}
