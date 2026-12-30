import type { EventTypeConvention } from '@/lib/api/types';
import type { FeedFaceName, FeedPictureName } from '@/lib/site/socialFeed/pictures';

export type EventShape = 'petal' | 'confetti' | 'balloon' | 'heart';
export type EventPointIcon = 'story' | 'comment' | 'qr' | 'heart' | 'photo' | 'lock';
export type EventActionIcon = 'church' | 'drink' | 'gift';
type Reaction = 'fire' | 'glasses' | 'heart' | 'love';

// An event the visitor can look at. Its words are under SiteSocialFeed.events.items, by the same key.
export type EventSample = {
    key: 'baptism' | 'party' | 'genderReveal' | 'wedding';
    eventType: EventTypeConvention;
    // Sets --on and --show while its radio button is the chosen one, so it also works without JavaScript.
    chosen: string;
    background: string;
    // The colours of its small icons.
    tones: string;
    points: readonly EventPointIcon[];
    shape: EventShape;
    // The three reactions beside the phone.
    around: readonly Reaction[];
    cover: { name: FeedPictureName; inPhone: string; inTab: string; phoneName?: FeedPictureName };
    actions: readonly EventActionIcon[];
    // Days, hours, minutes and seconds left.
    countdown: readonly string[];
    day: number;
    stories: readonly FeedFaceName[];
    author: FeedFaceName;
    photo: FeedPictureName;
    reactions: readonly Reaction[];
    likes: number;
    commenters: readonly FeedFaceName[];
};

export const EVENT_SAMPLES: readonly EventSample[] = [
    {
        key: 'baptism',
        eventType: 'BAPTISM',
        chosen: 'group-has-[input[value=baptism]:checked]/ev:[--on:1] group-has-[input[value=baptism]:checked]/ev:[--show:visible]',
        background: 'bg-[linear-gradient(135deg,#e2f1f7,#fdf1ea)]',
        tones: '[--a:#4fa9cf] [--b:#8fd0e6]',
        points: ['story', 'comment', 'qr'],
        shape: 'petal',
        around: ['heart', 'love', 'heart'],
        cover: { name: 'cover-baptism', inPhone: 'object-[50%_38%]', inTab: 'object-[50%_40%]' },
        actions: ['church', 'drink', 'gift'],
        countdown: ['43', '8', '21', '07'],
        day: 12,
        stories: ['face-maria', 'face-giorgos', 'face-theodora'],
        author: 'face-eleni',
        photo: 'baby-feet',
        reactions: ['heart', 'love'],
        likes: 58,
        commenters: ['face-theodora', 'face-giorgos'],
    },
    {
        key: 'party',
        eventType: 'PRIVATE_PARTY',
        chosen: 'group-has-[input[value=party]:checked]/ev:[--on:1] group-has-[input[value=party]:checked]/ev:[--show:visible]',
        background: 'bg-[linear-gradient(135deg,#efe6fb,#ffe6e4)]',
        tones: '[--a:#8a63ea] [--b:#e58ad0]',
        points: ['story', 'heart', 'qr'],
        shape: 'confetti',
        around: ['fire', 'glasses', 'love'],
        cover: { name: 'cover-party', inPhone: 'object-[50%_45%]', inTab: 'object-[50%_50%]' },
        actions: ['drink', 'gift'],
        countdown: ['12', '3', '40', '25'],
        day: 20,
        stories: ['face-andreas', 'face-katerina', 'face-nefeli'],
        author: 'face-petros',
        photo: 'cake',
        reactions: ['fire', 'glasses'],
        likes: 43,
        commenters: ['face-danai', 'face-andreas'],
    },
    {
        key: 'genderReveal',
        eventType: 'GENDER_REVEAL',
        chosen: 'group-has-[input[value=genderReveal]:checked]/ev:[--on:1] group-has-[input[value=genderReveal]:checked]/ev:[--show:visible]',
        background: 'bg-[linear-gradient(135deg,#dceefb,#fde6ee)]',
        tones: '[--a:#5fb0e6] [--b:#f39ab8]',
        points: ['photo', 'comment', 'lock'],
        shape: 'balloon',
        around: ['love', 'heart', 'fire'],
        cover: { name: 'cover-gender-reveal', inPhone: 'object-[50%_62%]', inTab: 'object-[50%_50%]' },
        actions: ['drink', 'gift'],
        countdown: ['27', '6', '15', '48'],
        day: 15,
        stories: ['face-eleni', 'face-andreas', 'face-katerina'],
        author: 'face-maria',
        photo: 'balloon',
        reactions: ['love', 'heart'],
        likes: 71,
        commenters: ['face-katerina', 'face-giorgos'],
    },
    {
        key: 'wedding',
        eventType: 'WEDDING',
        chosen: 'group-has-[input[value=wedding]:checked]/ev:[--on:1] group-has-[input[value=wedding]:checked]/ev:[--show:visible]',
        background: 'bg-[linear-gradient(135deg,#fde3e4,#fdeee0)]',
        tones: '[--a:#f0686f] [--b:#f9a14f]',
        points: ['story', 'comment', 'qr'],
        shape: 'heart',
        around: ['love', 'glasses', 'heart'],
        cover: { name: 'cover-wedding', inPhone: 'object-[50%_50%]', inTab: 'object-[50%_45%]', phoneName: 'couple-beach' },
        actions: ['church', 'drink', 'gift'],
        countdown: ['284', '5', '7', '11'],
        day: 7,
        stories: ['face-andreas', 'face-nefeli', 'face-danai'],
        author: 'face-maria-kosti',
        photo: 'last-dance',
        reactions: ['love', 'heart'],
        likes: 64,
        commenters: ['face-danai', 'face-andreas'],
    },
];
