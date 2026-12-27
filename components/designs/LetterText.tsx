import type { CSSProperties } from 'react';

import { wordsOf } from '@/lib/designs/letters';

type LetterTextProps = {
    text: string;
    // The host chose a colour for the text: it wins over the ones the design gives its letters.
    hasOwnColor: boolean;
};

// A text letter by letter, so a design can colour and move each. It is read aloud once, whole.
export function LetterText({ text, hasOwnColor }: LetterTextProps) {
    const styleOf = (number: number) => ({ '--i': number, color: hasOwnColor ? 'inherit' : undefined }) as CSSProperties;
    return (
        <>
            <span className="dz_sr">{text}</span>
            <span aria-hidden="true">
                {wordsOf(text).map((word, index) =>
                    typeof word === 'string' ? (
                        word
                    ) : (
                        <span key={index} className="dz_word">
                            {word.letters.map((letter, place) => (
                                <span key={place} className="dz" data-letter="" style={styleOf(word.first + place)}>
                                    {letter}
                                </span>
                            ))}
                        </span>
                    ),
                )}
            </span>
        </>
    );
}
