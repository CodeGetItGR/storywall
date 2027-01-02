'use client';

import { motion } from 'framer-motion';

import { QrCardFace } from '@/components/site/qr/QrCardFace';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import type { Locale } from '@/i18n/config';
import { CARD_WIPE, CARD_WIPE_INNER } from '@/lib/site/motion/qr';
import { QR_CARD_DESIGNS, type QrCardKey } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

export type QrCardSheetProps = {
    alts: Record<QrCardKey, string>;
    // Around each design, for the phone, where the card is larger than the screen.
    className?: string;
    current: number;
    locale: Locale;
    previous: number | null;
    sizes: string;
};

const IN_PLACE = { transform: 'translateX(0%)' };

// All the designs on one sheet, with the picked one on top. A new one wipes in from the left over the old one.
export function QrCardSheet({ alts, className, current, locale, previous, sizes }: QrCardSheetProps) {
    const still = useSiteMotionStill();

    return QR_CARD_DESIGNS.map((design, index) => {
        const isCurrent = index === current;
        const isWiping = isCurrent && previous !== null && !still;
        return (
            <motion.div
                animate={isWiping ? CARD_WIPE.animate : IN_PLACE}
                className={cn('absolute inset-0 overflow-hidden', isCurrent ? 'z-2' : index === previous ? 'z-1' : 'invisible')}
                initial={false}
                key={design.key}
                transition={isWiping ? CARD_WIPE.transition : { duration: 0 }}
            >
                <motion.div
                    animate={isWiping ? CARD_WIPE_INNER.animate : IN_PLACE}
                    className="absolute inset-0"
                    initial={false}
                    transition={isWiping ? CARD_WIPE_INNER.transition : { duration: 0 }}
                >
                    <div className={cn('absolute inset-0', className)}>
                        <QrCardFace alt={alts[design.key]} design={design} locale={locale} sizes={sizes} />
                    </div>
                </motion.div>
            </motion.div>
        );
    });
}
