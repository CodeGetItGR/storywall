import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import { loadProofDesign, type ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { PROOF_EVENT, PROOF_EVENT_ID, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { saveBest } from '@/lib/designs/bestScore';
import type { DesignSectionName } from '@/lib/designs/contract';
import type { InvitationDocument } from '@/lib/invitation/document';

type StoryProps = {
    editing?: boolean;
    opening?: boolean;
    still?: boolean;
    event?: ProofEvent;
    start?: InvitationDocument;
    sections?: readonly DesignSectionName[];
};

const FAMILY: readonly DesignSectionName[] = ['parents', 'godparents'];

// The sheets' painted edges and backgrounds are CSS pictures, which Storybook doesn't wait for, so they are fetched first.
async function loadDesign(): Promise<{ design: ProofDesign }> {
    const design = await loadProofDesign();
    await Promise.all(
        Object.values(design.urls).map((url) => {
            const image = new Image();
            image.src = url;
            return image.decode();
        }),
    );
    return { design };
}

const meta = {
    title: 'Designs/Circus',
    component: DesignProofStory,
    parameters: { layout: 'fullscreen' },
    loaders: [loadDesign],
    render: (args, { loaded }) => <DesignProofStory {...args} design={(loaded as { design: ProofDesign }).design} />,
} satisfies Meta<typeof DesignProofStory>;

export default meta;
type Story = StoryObj<typeof meta>;

function DesignProofStory({ design, ...props }: StoryProps & { design?: ProofDesign }) {
    const lang = useLocale() === 'el' ? 'el' : 'en';
    // Sky above a sheet's wet edge. The cover has none.
    const hasEdge = props.sections !== undefined && !props.sections.includes('cover');
    if (!design) return null;
    return (
        <div style={{ paddingTop: hasEdge ? 120 : 0, background: '#bfe4f1' }}>
            <DesignProof design={design} lang={lang} {...props} />
        </div>
    );
}

// The whole page moving, as guests see it. Not pictured: no two moments are the same.
export const Moving: Story = { tags: ['visual-skip'] };

// The stories below have movement off. They open in either language, so their steps look for no words of the design's.

// The row a finger pulls, with its two buttons once they are there.
async function rowOf(canvasElement: HTMLElement) {
    const row = canvasElement.querySelector<HTMLElement>('.dz_scroll')!;
    const buttons = () => canvasElement.querySelectorAll<HTMLButtonElement>('.dz_app-scroll-buttons button');
    await waitFor(() => expect(buttons()).toHaveLength(2));
    const [previous, next] = buttons();
    return { row, previous, next };
}

// What a guest sees first: the closed curtain.
export const Curtain: Story = {
    args: { still: true, opening: true, sections: ['cover'] },
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(canvasElement.querySelector('.dz_curtain-tap')).toHaveFocus());
    },
};

// The first screen, with the name in letters of its own colours.
export const Cover: Story = { args: { still: true, sections: ['cover'] } };

// A name of two long words gets smaller until each fits in a line.
export const CoverWithLongName: Story = {
    args: { still: true, sections: ['cover'], event: { ...PROOF_EVENT, title: 'Κωνσταντίνος-Αλέξανδρος' } },
};

// The hosts' own words on a cloud.
export const Poem: Story = { args: { still: true, sections: ['invitation'] } };

// The days, hours, minutes and seconds left, each on a balloon.
export const Countdown: Story = { args: { still: true, sections: ['countdown'] } };

// The train: its locomotive and the first wagon at the edge, the buttons that pull it and the four calendars.
export const Schedule: Story = { args: { still: true, sections: ['schedule'] } };

const [CEREMONY, ...PARTY] = PROOF_EVENT.sessions!;
// Twelve things on two days, one with a long name.
const TWELVE: ProofEvent = {
    ...PROOF_EVENT,
    sessions: Array.from({ length: 12 }, (_, index) => {
        const session = PROOF_EVENT.sessions![index % 4];
        return {
            ...session,
            id: `session-${index}`,
            title: index === 1 ? PARTY.map(({ title }) => title).join(', ') : session.title,
            startAt: `2027-05-${index < 7 ? '08' : '09'}T${index + 10}:00:00+03:00`,
        };
    }),
};
export const ScheduleOfTwelve: Story = {
    args: { still: true, sections: ['schedule'], event: TWELVE },
    // To the second day, whose first wagon says so. The colours have started again by then.
    play: async ({ canvasElement }) => {
        const { row, next } = await rowOf(canvasElement);
        const wagon = row.querySelectorAll<HTMLElement>('.dz_item')[7];
        row.scrollTo({ left: wagon.offsetLeft - row.clientWidth / 2 + wagon.offsetWidth / 2, behavior: 'instant' });
        await waitFor(() => expect(next).toBeEnabled());
    },
};

// One thing to come. On a wide page all of the train shows, in the middle, and there are no buttons.
export const ScheduleOfOne: Story = { args: { still: true, sections: ['schedule'], event: { ...PROOF_EVENT, sessions: [CEREMONY] } } };

// A card for each place: the chapel for the ceremony, the party tent for the other.
export const Places: Story = { args: { still: true, sections: ['places'] } };

// Three places: one with a long name, one with two things held there, one with nothing but its name.
const THREE_PLACES: ProofEvent = {
    ...PROOF_EVENT,
    sessions: PROOF_EVENT.sessions!.map((session, index) => ({
        ...session,
        title: index === 3 ? '' : session.title,
        locationName: ['Ιερός Ναός Κωνσταντίνου και Ελένης Παλαιού Φαλήρου', 'Κτήμα Μεγάλη Σκηνή', 'Κτήμα Μεγάλη Σκηνή', 'Παραλία'][index],
    })),
};
export const ThreePlaces: Story = { args: { still: true, sections: ['places'], event: THREE_PLACES } };

// The event's own place, with its address, before there is a schedule.
export const OnePlace: Story = {
    args: {
        still: true,
        sections: ['places'],
        event: {
            ...PROOF_EVENT,
            sessions: null,
            location: { name: 'Κτήμα Μεγάλη Σκηνή', address: 'Λεωφόρος Κωνσταντινουπόλεως 128, Παλαιό Φάληρο', mapsUrl: null },
        },
    },
};

// The balloon game before it starts: its sky with nothing in it, the score and the clock.
export const Game: Story = { args: { still: true, sections: ['game'] } };

// At its end, with two popped. The rest of its twenty seconds is over at once.
export const GameOver: Story = {
    args: { still: true, sections: ['game'] },
    play: async ({ canvasElement }) => {
        const find = (selector: string) =>
            waitFor(() => {
                const found = canvasElement.querySelector<HTMLElement>(selector);
                expect(found).not.toBeNull();
                return found!;
            });
        // A better score from before would be the record.
        saveBest(PROOF_EVENT_ID, 0);
        await userEvent.click(await find('.dz_app-game-start button'));
        for (const _ of [1, 2]) await userEvent.click(await find('[data-flying]'));
        const now = performance.now.bind(performance);
        performance.now = () => now() + 20_000;
        try {
            await find('.dz_app-game-start button[aria-disabled="false"]');
        } finally {
            performance.now = now;
        }
    },
};

// The hosts' photos on their pegs, and the carousel under them.
export const Album: Story = { args: { still: true, sections: ['photos'] } };

// One photo hangs in the middle.
export const AlbumOfOne: Story = {
    args: { still: true, sections: ['photos'], event: { ...PROOF_EVENT, photos: PROOF_EVENT.photos.slice(0, 1) } },
};

// Ten, pulled to the last one.
const TEN: ProofEvent = {
    ...PROOF_EVENT,
    photos: Array.from({ length: 10 }, (_, index) => ({ ...PROOF_EVENT.photos[index % 4], id: `photo-${index}` })),
};
export const AlbumOfTen: Story = {
    args: { still: true, sections: ['photos'], event: TEN },
    play: async ({ canvasElement }) => {
        const { row, previous } = await rowOf(canvasElement);
        row.scrollTo({ left: row.scrollWidth, behavior: 'instant' });
        await waitFor(() => expect(previous).toBeEnabled());
    },
};

// The guests' wishes, each on a balloon, and the form for one more.
export const Wishes: Story = { args: { still: true, sections: ['wishes'] } };

// Long names, and a long wish just sent: it is in front, cut after four lines, and on a phone the last one goes on sideways.
export const WishesWithLongOneSent: Story = {
    args: {
        still: true,
        sections: ['wishes'],
        event: {
            ...PROOF_EVENT,
            wishes: PROOF_EVENT.wishes.map((wish, index) => ({
                ...wish,
                guestName: index % 2 ? 'Θείος Κωνσταντίνος και θεία Κωνσταντίνα' : 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου',
            })),
        },
    },
    play: async ({ canvasElement }) => {
        const wishes = PROOF_EVENT.wishes.map(({ message }) => message).join(' ');
        await userEvent.type(within(canvasElement).getByRole('textbox'), `${wishes} ${wishes}`, { delay: null });
        await userEvent.click(canvasElement.querySelector('form button')!);
        await waitFor(() => expect(canvasElement.querySelectorAll('.dz-wish')).toHaveLength(5));
        await waitFor(() => expect(within(canvasElement).getByRole('status')).not.toBeEmptyDOMElement());
    },
};

// Nobody has written one yet.
export const WishesBeforeTheFirst: Story = { args: { still: true, sections: ['wishes'], event: { ...PROOF_EVENT, wishes: [] } } };

// The box, closed as a guest finds it.
export const Gift: Story = { args: { still: true, sections: ['gift'] } };

// A tap takes the lid off and shows the account. Its number stays inside the panel.
const openGift: Story['play'] = async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('.dz_box')!);
    const number = within(canvasElement).getByText(PROOF_EVENT.gift.iban);
    await expect(number).toBeVisible();
    await waitFor(() => expect(number.scrollWidth).toBeLessThanOrEqual(number.parentElement!.clientWidth));
};
export const GiftOpened: Story = { args: { still: true, sections: ['gift'] }, play: openGift };

// Long names go onto a second line.
export const GiftWithLongNames: Story = {
    args: {
        still: true,
        sections: ['gift'],
        event: { ...PROOF_EVENT, gift: { ...PROOF_EVENT.gift, holder: 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου', bank: 'Συνεταιριστική Τράπεζα' } },
    },
    play: openGift,
};

// The reply every invitation has, under the lion at night.
export const Reply: Story = { args: { still: true, sections: ['rsvp'] } };

// By when, and three parts of the day to answer for: one answered with a yes, one with a no. The hills stay at the end.
const THREE_REPLIES: ProofEvent = {
    ...PROOF_EVENT,
    rsvp: {
        deadline: '2027-04-30T20:59:00Z',
        sessions: PROOF_EVENT.sessions!.slice(0, 3).map(({ id, title, startAt }) => ({ id, title, startAt })),
    },
};
export const ReplyForThreeSessions: Story = {
    args: { still: true, sections: ['rsvp'], event: THREE_REPLIES },
    play: async ({ canvasElement }) => {
        const answers = canvasElement.querySelectorAll<HTMLElement>('.rsvp-session [data-part="choice"]');
        await userEvent.click(answers[0]);
        await userEvent.click(answers[3]);
        await waitFor(() => expect([...answers].map((one) => 'selected' in one.dataset)).toEqual([true, false, false, true, false, false]));
    },
};

// Whoever can't come isn't asked how many they are. The phone's number is missing.
export const ReplyThatCantBeSent: Story = {
    args: { still: true, sections: ['rsvp'] },
    play: async ({ canvasElement }) => {
        const [, no] = canvasElement.querySelectorAll<HTMLElement>('[data-part="choice"]');
        await userEvent.click(no);
        await userEvent.type(canvasElement.querySelector('[name="guestName"]')!, 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου', { delay: null });
        await userEvent.type(canvasElement.querySelector('[name="phone"]')!, '12', { delay: null });
        await userEvent.click(canvasElement.querySelector('form [data-part="button"]')!);
        await waitFor(() => expect(within(canvasElement).getByRole('status')).not.toBeEmptyDOMElement());
    },
};

// The thanks in the place of the form.
export const ReplySent: Story = {
    args: { still: true, sections: ['rsvp'] },
    play: async ({ canvasElement }) => {
        await userEvent.type(canvasElement.querySelector('[name="guestName"]')!, 'Μαρία', { delay: null });
        await userEvent.type(canvasElement.querySelector('[name="phone"]')!, '6900000000', { delay: null });
        await userEvent.click(canvasElement.querySelector('form [data-part="button"]')!);
        await waitFor(() => expect(canvasElement.querySelector('.rsvp-thanks')).toHaveFocus());
    },
};

// The parents and the godparents. A part of it that is laid over the whole page stays in the design's own frame.
export const Family: Story = {
    args: { still: true, sections: FAMILY },
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector<HTMLElement>('.dz_root')!;
        const cover = root.appendChild(document.createElement('i'));
        cover.style.cssText = 'position: absolute; inset: -3000px 0; z-index: 1';
        root.style.zIndex = '9999';
        const { left, top } = root.getBoundingClientRect();
        const isCovered = (y: number) => document.elementFromPoint(left + 20, y) === cover;
        // On the design, on its painted edge, and in the sky above that.
        expect([isCovered(top + 20), isCovered(top - 60), isCovered(top - 100)]).toEqual([true, true, false]);
        cover.remove();
        root.style.zIndex = '';
    },
};

function longNames(): InvitationDocument {
    const document = proofDocument();
    const [parents, godparents] = document.sections;
    if (parents.type === 'parentsPhoto') parents.data.parentA.name = 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου';
    if (godparents.type === 'godparents') godparents.data.godparents.push({ id: 'third', name: 'Γιώργος' });
    return document;
}

// A long name and a third godparent, whose card takes the first look again.
export const FamilyWithLongNamesAndThree: Story = { args: { still: true, sections: FAMILY, start: longNames() } };

// The host types over a parent's name. A tap on it lands there whatever the design paints over it.
export const Typing: Story = {
    args: { editing: true, still: true, sections: FAMILY },
    play: async ({ canvasElement }) => {
        const name = within(canvasElement).getByRole('button', { name: 'Σταύρος' });
        const paint = document.head.appendChild(document.createElement('style'));
        paint.textContent = `.dz-card, .dz-name { pointer-events: none }
            .dz-card { position: relative }
            .dz-card::after, .dz-sheet::after { content: ''; position: absolute; inset: 0 }`;
        name.scrollIntoView({ block: 'center' });
        const { left, top, width, height } = name.getBoundingClientRect();
        expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(name);
        paint.remove();
        await userEvent.click(name);
        const box = await within(canvasElement).findByRole('textbox');
        await userEvent.type(box, ' Μ.');
        await waitFor(() => expect(box).toHaveTextContent('Σταύρος Μ.'));
    },
};
