import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { getApiErrorMessageKey } from '@/lib/api/errorMessageKeys';
import { getErrorCode } from '@/lib/api/errors';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

type Values = Record<string, string | number>;

// next-intl types keys by literal, and these come from a table.
function say(locale: 'el' | 'en', key: string, values?: Values): string {
    const t = createTranslator({ locale, messages: locale === 'el' ? el : en }) as unknown as (key: string, values?: Values) => string;
    return t(key, values);
}

// The approved words, section 7 of docs/superpowers/specs/2026-12-31-try-a-design-without-account-design.md.
const TEXTS: [key: string, el: string, en: string, values?: Values][] = [
    ['SiteShared.showcase.tryFree', 'Δοκίμασε δωρεάν τώρα', 'Try it free'],
    ['SiteShared.showcase.from', 'από 69€', 'from 69€', { price: '69€' }],
    [
        'InvitationTrial.keptNote',
        'Κρατάμε την πρόσκληση για 7 ημέρες από την τελευταία αλλαγή. Ανοίγει μόνο από αυτόν τον browser.',
        'We keep the invitation for 7 days after your last change. It opens only in this browser.',
    ],
    ['InvitationTrial.gone.title', 'Δεν μπορούμε να ανοίξουμε αυτή την πρόσκληση', "We can't open this invitation"],
    [
        'InvitationTrial.gone.signedOut',
        'Αν έχετε λογαριασμό, συνδεθείτε. Χωρίς λογαριασμό, οι προσκλήσεις διαγράφονται 7 ημέρες μετά την τελευταία αλλαγή.',
        'If you have an account, sign in. Without one, invitations are deleted 7 days after the last change.',
    ],
    [
        'InvitationTrial.gone.signedIn',
        'Όσες δεν δημοσιεύονται διαγράφονται 30 ημέρες μετά την τελευταία αλλαγή.',
        'Unpublished invitations are deleted 30 days after the last change.',
    ],
    ['InvitationTrial.gone.startAgain', 'Ξεκινήστε από την αρχή', 'Start again'],
    ['InvitationTrial.notRemembered', 'Αν κλείσετε τη σελίδα, η πρόσκληση θα χαθεί.', 'If you close this page, your invitation will be lost.'],
    ['InvitationTrial.unfinished.heading', 'Προσκλήσεις που δεν τελειώσατε', 'Unfinished invitations'],
    [
        'InvitationTrial.unfinished.deletedOn',
        'Θα διαγραφεί στις X αν δεν γίνει κάποια αλλαγή.',
        'It will be deleted on X if nothing changes.',
        { date: 'X' },
    ],
    ['InvitationTrial.delete.title', 'Διαγραφή πρόσκλησης;', 'Delete invitation?'],
    [
        'InvitationTrial.delete.body',
        'Η πρόσκληση και οι φωτογραφίες της διαγράφονται. Δεν μπορεί να αναιρεθεί.',
        "The invitation and its photos are deleted. This can't be undone.",
    ],
    [
        'InvitationTrial.publishFailed',
        'Κάτι δεν πήγε καλά και δεν χρεωθήκατε. Η πρόσκλησή σας είναι αποθηκευμένη. Δοκιμάστε ξανά.',
        "Something went wrong and you haven't been charged. Your invitation is saved. Try again.",
    ],
    [
        'InvitationTrial.notInPlan',
        'Δεν περιλαμβάνει: QR. Δεν θα εμφανιστεί στην πρόσκληση.',
        "Doesn't include: QR. It won't show on the invitation.",
        { count: 1, list: 'QR' },
    ],
    [
        'InvitationTrial.notInPlan',
        'Δεν περιλαμβάνει: A, B. Δεν θα εμφανιστούν στην πρόσκληση.',
        "Doesn't include: A, B. They won't show on the invitation.",
        { count: 2, list: 'A, B' },
    ],
    ['PlanNames.products.INVITATION_QR', 'Προσκλητήριο + QR', 'Invitation + QR'],
    ['PlanNames.products.INVITATION_BOOK', 'Προσκλητήριο + ευχολόγιο', 'Invitation + guest book'],
    ['PlanNames.products.INVITATION_QR_BOOK', 'Προσκλητήριο + QR + ευχολόγιο', 'Invitation + QR + guest book'],
    ['AdminPage.plans.priceTable.addUp', 'Άθροιση τιμών', 'Add up the prices'],
];

describe('the approved texts', () => {
    it.each(TEXTS)('%s', (key, greek, english, values) => {
        expect(say('el', key, values)).toBe(greek);
        expect(say('en', key, values)).toBe(english);
    });
});

const ERRORS: [code: number, el: string, en: string][] = [
    [5240, 'Έχετε ήδη 2 προσκλήσεις που δεν τελειώσατε. Διαγράψτε μία για να ξεκινήσετε νέα.', 'You already have 2 unfinished invitations. Delete one to start another.'],
    [5241, 'Δεν μπορείτε να ξεκινήσετε νέα πρόσκληση αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα.', "You can't start a new invitation right now. Try again later."],
    [5242, 'Δεν μπορείτε να ανεβάσετε φωτογραφίες αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα.', "You can't upload photos right now. Try again later."],
    [5243, 'Έχετε ήδη επιλέξει πλάνο για αυτή την πρόσκληση.', 'You already chose a plan for this invitation.'],
];

describe('the server’s refusals', () => {
    it.each(ERRORS)('says %i in the approved words', (errorCode, greek, english) => {
        const key = `ApiErrors.${getApiErrorMessageKey(getErrorCode(new ApiError(409, { errorCode })))}`;
        expect(say('el', key)).toBe(greek);
        expect(say('en', key)).toBe(english);
    });

    it.each([5239, 5244])('has no words of its own for %i, which its caller handles', (errorCode) => {
        expect(getApiErrorMessageKey(errorCode)).toBe('conflict');
    });
});
