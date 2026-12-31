import type { EventTypeModuleChoicesDto, EventTypeModuleChoicesRequestDto } from '@/lib/api/types';
import { FEED_ADD_TYPES } from '@/lib/feedAddList';

// The Modules tab of an event type: what each product has on an event of the type, and the sections of its invitation.

export type ModuleList = keyof EventTypeModuleChoicesDto;
export type ModuleChoice = { list: ModuleList; key: string };
// A switch as an admin left it, not saved yet.
export type ModuleFlip = ModuleChoice & { isOn: boolean };
// What is switched on, per list.
export type ModuleChoices = Readonly<Record<ModuleList, readonly string[]>>;

export const MODULE_CARDS = ['invitation', 'socialFeed'] as const;
export type ModuleCard = (typeof MODULE_CARDS)[number];

const CARD_LISTS: Record<ModuleCard, readonly ModuleList[]> = { invitation: ['sections', 'invitation'], socialFeed: ['socialFeed'] };

// The page's order. The server's answer has the keys in two lists, so theirs is lost.
const ORDER: Record<ModuleList, readonly string[]> = {
    sections: FEED_ADD_TYPES,
    invitation: ['wishlist', 'he_or_she'],
    socialFeed: ['rsvp', 'stories', 'playlist', 'member_roles', 'co_hosts', 'vendors', 'wishlist', 'quiz_polls', 'theme', 'he_or_she'],
};
const ALWAYS_ORDER: Record<ModuleCard, readonly string[]> = {
    invitation: ['invitation', 'date', 'schedule', 'rsvp', 'photo', 'blank', 'qr_cards'],
    socialFeed: ['posts', 'gallery', 'wishbook', 'schedule', 'qr_cards'],
};

// A key the page doesn't know goes last.
function inOrder<T>(items: readonly T[], keyOf: (item: T) => string, order: readonly string[]): T[] {
    const place = (item: T) => {
        const at = order.indexOf(keyOf(item));
        return at === -1 ? order.length : at;
    };
    return [...items].sort((a, b) => place(a) - place(b));
}

// The invitation itself is the product, not one of its parts.
const THE_INVITATION = 'save_my_date';
// Every invitation has its cover, which is no section of the server's.
const COVER: ModuleChoice = { list: 'sections', key: 'feedCover' };

export function alwaysThere(choices: EventTypeModuleChoicesDto, card: ModuleCard): ModuleChoice[] {
    const parts = CARD_LISTS[card].flatMap((list) => choices[list].always.map((key) => ({ list, key }))).filter(({ key }) => key !== THE_INVITATION);
    return [...(card === 'invitation' ? [COVER] : []), ...inOrder(parts, ({ key }) => key, ALWAYS_ORDER[card])];
}

export function switchesOf(choices: EventTypeModuleChoicesDto, card: ModuleCard): ModuleChoice[] {
    return CARD_LISTS[card].flatMap((list) =>
        inOrder([...choices[list].on, ...choices[list].off], (key) => key, ORDER[list]).map((key) => ({ list, key })),
    );
}

function switchedOn(choices: EventTypeModuleChoicesDto): ModuleChoices {
    return { invitation: choices.invitation.on, socialFeed: choices.socialFeed.on, sections: choices.sections.on };
}

export function isOn(choices: ModuleChoices, { list, key }: ModuleChoice): boolean {
    return choices[list].includes(key);
}

export function flipChoice(flips: readonly ModuleFlip[], { list, key }: ModuleChoice, isOn: boolean): ModuleFlip[] {
    return [...flips.filter((flip) => flip.list !== list || flip.key !== key), { list, key, isOn }];
}

// What is saved, with the flipped switches on top.
export function withFlips(choices: EventTypeModuleChoicesDto, flips: readonly ModuleFlip[]): ModuleChoices {
    return flips.reduce<ModuleChoices>((wanted, { list, key, isOn }) => {
        const others = wanted[list].filter((item) => item !== key);
        return { ...wanted, [list]: isOn ? [...others, key] : others };
    }, switchedOn(choices));
}

// What saving would switch on and off, in the page's order. Flipped twice is no change.
export function choiceChanges(choices: EventTypeModuleChoicesDto, wanted: ModuleChoices): { on: ModuleChoice[]; off: ModuleChoice[] } {
    const saved = switchedOn(choices);
    const changed = MODULE_CARDS.flatMap((card) => switchesOf(choices, card)).filter((choice) => isOn(saved, choice) !== isOn(wanted, choice));
    return { on: changed.filter((choice) => isOn(wanted, choice)), off: changed.filter((choice) => !isOn(wanted, choice)) };
}

// Both products have a switch for it, so its name alone doesn't say which one was flipped.
export function isInBothProducts(choices: EventTypeModuleChoicesDto, { list, key }: ModuleChoice): boolean {
    if (list === 'sections') return false;
    const other = choices[list === 'invitation' ? 'socialFeed' : 'invitation'];
    return other.on.includes(key) || other.off.includes(key);
}

export function choicesRequest(choices: ModuleChoices): EventTypeModuleChoicesRequestDto {
    return { invitation: [...choices.invitation], socialFeed: [...choices.socialFeed], sections: [...choices.sections] };
}
