import type { ShowcaseEventType } from '@/lib/site/showcase';

type ShowcaseLook = {
    background: string;
    // Decoration beside the event type's name. Null: no picture yet, the colour alone.
    photo: string | null;
};

// How each event type's tab looks. The board's colours; the types it doesn't draw take the nearest one.
export const SHOWCASE_LOOKS: Record<ShowcaseEventType, ShowcaseLook> = {
    WEDDING: { background: 'linear-gradient(90deg,#f6e3c3 30%,#fde39a 75%)', photo: '/site/showcase/wedding.webp' },
    BAPTISM: { background: 'linear-gradient(90deg,#dcece6,#cfeee6)', photo: '/site/showcase/baptism.webp' },
    GENDER_REVEAL: { background: 'linear-gradient(90deg,#f3d9c9,#f6c9b3)', photo: '/site/showcase/gender-reveal.webp' },
    BABY_SHOWER: { background: 'linear-gradient(90deg,#d8e8ec,#cdebf2)', photo: '/site/showcase/baby-shower.webp' },
    BIRTHDAY: { background: 'linear-gradient(90deg,#f5dbe2,#f8d2dc)', photo: '/site/showcase/birthday.webp' },
    SOCIAL_EVENT: { background: 'linear-gradient(90deg,#e4dbe9,#ded2ee)', photo: '/site/showcase/social.webp' },
    PRIVATE_PARTY: { background: 'linear-gradient(90deg,#e4dbe9,#ded2ee)', photo: '/site/showcase/party.webp' },
    REUNION: { background: 'linear-gradient(90deg,#f6dcc3,#fac99a)', photo: null },
    GRADUATION: { background: 'linear-gradient(90deg,#d9ece6,#cfeae2)', photo: null },
};
