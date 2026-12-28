import type { DesignWords } from '@/lib/designs/format';

// The app's own new words on the trial page. They move to the messages when real invitations use them.
export const PROOF_WORDS = {
    reply: { el: 'Θα έρθετε;', en: 'Will you come?' },
    previous: { el: 'Προηγούμενο', en: 'Previous' },
    next: { el: 'Επόμενο', en: 'Next' },
    hint: { el: 'Πατήστε για να ανοίξετε', en: 'Tap to open' },
    skip: { el: 'Παράλειψη', en: 'Skip' },
    secondsLeft: { el: 'Δευτερόλεπτα που απομένουν: {n}', en: 'Seconds left: {n}' },
} satisfies Record<string, DesignWords>;
