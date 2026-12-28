import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

// The app's own words inside a design made of files (KAN-363).
export function useDesignWords() {
    const t = useTranslations('InvitationDesign');
    return useMemo(
        () => ({
            // On the cover's button that leads to the reply.
            reply: t('reply'),
            previous: t('previous'),
            next: t('next'),
            // What to do with the curtain, and the way past it.
            openHint: t('openHint'),
            skip: t('skip'),
            // As it is written, with {n} in it: whoever has the clock puts the number in.
            secondsLeft: t.raw('secondsLeft') as string,
        }),
        [t],
    );
}

export type AppDesignWords = ReturnType<typeof useDesignWords>;
