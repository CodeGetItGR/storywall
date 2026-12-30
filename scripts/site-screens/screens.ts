import type { CaptureLocale } from '../visual/config';

// The app screens the landing pages show, each from its own story (components/site/screens). A story marks the box to
// save with `data-site-screen` and each place a phone should pause its scroll with `data-scroll-stop="name"`.

export const SCREEN_VIEWPORT = { width: 390, height: 844 };
export const SCREEN_SCALE = 3;
// WebP can't hold a side longer than this.
export const MAX_PICTURE_SIDE = 16_383;

export const PICTURES_DIR = 'public/site/screens';
export const MANIFEST_FILE = 'lib/site/screens.json';

export type Screen = { name: string; storyId: string; transparent?: boolean };

export const SCREENS: Screen[] = [
    // Social Feed
    { name: 'feed-top', storyId: 'site-screens-feed--top-of-feed' },
    { name: 'feed-post', storyId: 'site-screens-feed--post-with-comments' },
    { name: 'feed-strip', storyId: 'site-screens-feed--home-feed-strip' },
    { name: 'feed-bar', storyId: 'site-screens-feed--home-feed-bar', transparent: true },
    { name: 'feed-bar-menu', storyId: 'site-screens-feed--home-feed-bar-menu', transparent: true },
    { name: 'feed-new-post', storyId: 'site-screens-feed--new-post-strip' },
    // Invitation
    { name: 'invitation-wedding', storyId: 'site-screens-invitation--wedding' },
    { name: 'invitation-wedding-dark', storyId: 'site-screens-invitation--wedding-dark' },
    { name: 'invitation-baptism', storyId: 'site-screens-invitation--baptism' },
    { name: 'invitation-editor', storyId: 'site-screens-invitation--editor' },
    // RSVP
    { name: 'rsvp-form', storyId: 'site-screens-rsvp--form' },
    { name: 'rsvp-replies', storyId: 'site-screens-rsvp--replies' },
    { name: 'rsvp-guest-list', storyId: 'site-screens-rsvp--guest-list' },
    // QR Photo Upload
    { name: 'qr-choices', storyId: 'site-screens-photos--qr-choices' },
    { name: 'qr-upload', storyId: 'site-screens-photos--qr-upload' },
    { name: 'gallery', storyId: 'site-screens-photos--gallery' },
    // Wishbook
    { name: 'wishbook', storyId: 'site-screens-wishbook--messages' },
];

export const pictureFile = (name: string, locale: CaptureLocale) => `${name}-${locale}.webp`;
