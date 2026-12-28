import { z } from 'zod';

import { elementSchema, photoFrameFieldsSchema } from '@/lib/invitation/elements';
import {
    colorSchema,
    eventLinkSchema,
    fontSchema,
    idSchema,
    imageRefSchema,
    linkSchema,
    shortTextSchema,
    textSchema,
    textStyleSchema,
} from '@/lib/invitation/primitives';
import { sectionStyleSchema } from '@/lib/invitation/sectionStyle';

// One schema per section type. Every section stores its own fields in `data`;
// the style of a text field lives in `textStyles` under the field's path
// (`title`, `partnerA.name`, `items.<itemId>.label`).

const text = textSchema;
const size = z.number().min(6).max(400);
const borderWidth = z.number().min(0).max(40);

const decorationSchema = z
    .object({ image: imageRefSchema, width: z.number().min(20).max(2000) })
    .strict();

export type SectionDecoration = z.infer<typeof decorationSchema>;

// Where the event's cover photo sits inside the theme's frame on the feed's cover (KAN-326). coverMediaId says which photo
// the position belongs to: a new cover photo starts centred.
const coverFramePhotoSchema = z
    .object({
        coverMediaId: idSchema,
        imageX: z.number().min(0).max(100),
        imageY: z.number().min(0).max(100),
        zoom: z.number().min(0.1).max(10),
        imageWidth: z.number().min(0).max(20_000),
        imageHeight: z.number().min(0).max(20_000),
    })
    .strict();

export type CoverFramePhoto = z.infer<typeof coverFramePhotoSchema>;

const namedPhotoSchema = z
    .object({ id: idSchema, name: text, photo: imageRefSchema.optional() })
    .strict();

// A graduate's fun facts: one line each (KAN-306).
export const GRADUATE_MAX_FACTS = 3;

// One graduate on the feed's top and in the Graduates cards (KAN-302, KAN-306).
const graduateSchema = z
    .object({
        id: idSchema,
        name: text,
        degree: text,
        university: text,
        photo: imageRefSchema.optional(),
        facts: z.array(shortTextSchema).max(GRADUATE_MAX_FACTS).optional(),
    })
    .strict();

export type Graduate = z.infer<typeof graduateSchema>;

// The most graduates one event lists.
const GRADUATES_MAX = 10;

const contactLinksSchema = {
    phone: shortTextSchema,
    sms: shortTextSchema,
    email: shortTextSchema,
    facebook: linkSchema,
    instagram: linkSchema,
    tiktok: linkSchema,
};

const partnerContactSchema = z.object({ name: text, ...contactLinksSchema }).strict();

const iconStyleSchema = z.object({ font: fontSchema.optional(), color: colorSchema.optional() }).strict();

const partnerProfileSchema = z
    .object({ name: text, role: text, familyLabel: text, familyNames: text })
    .strict();

// The theme's frame a partner's photo sits in, in a new event's invitation: set by a theme switch.
const partnerFrameSchema = photoFrameFieldsSchema.pick({ boxScale: true, animation: true }).extend({ frameId: idSchema }).strict();

export type PartnerFrame = z.infer<typeof partnerFrameSchema>;

const parentSchema = z
    .object({ label: text, name: text, photo: imageRefSchema.optional(), frame: partnerFrameSchema.optional() })
    .strict();

const coupleProfileSchema = partnerProfileSchema.extend({ photo: imageRefSchema.optional(), frame: partnerFrameSchema.optional() }).strict();

const programStyleSchema = z
    .object({
        font: fontSchema.optional(),
        size: size.optional(),
        color: colorSchema.optional(),
        timeFont: fontSchema.optional(),
        timeSize: size.optional(),
        timeColor: colorSchema.optional(),
        labelFont: fontSchema.optional(),
        labelSize: size.optional(),
        labelColor: colorSchema.optional(),
        descriptionSize: size.optional(),
        iconColor: colorSchema.optional(),
        nodeColor: colorSchema.optional(),
        lineWidth: borderWidth.optional(),
    })
    .strict();

export const PROGRAM_ICONS = [
    'baptism', 'balloon', 'cake', 'champagne', 'church', 'cocktail', 'confetti', 'cross', 'cupcake',
    'dance', 'dinner', 'disco', 'dove', 'flowers', 'gift', 'heart', 'music', 'rings', 'stars',
] as const;

const programIconSchema = z.discriminatedUnion('kind', [
    // "auto" picks an icon from the row's label.
    z.object({ kind: z.literal('auto') }).strict(),
    z.object({ kind: z.literal('none') }).strict(),
    z.object({ kind: z.literal('preset'), key: z.enum(PROGRAM_ICONS) }).strict(),
    z
        .object({ kind: z.literal('custom'), image: imageRefSchema, mode: z.enum(['image', 'mask']), name: shortTextSchema })
        .strict(),
]);

export const DATE_DISPLAY_STYLES = [
    'original', 'stacked', 'editorial', 'vertical', 'bullet', 'split', 'triple', 'calendar',
] as const;

// The Graduates block's looks (KAN-302). A block saved before styles existed has none and draws as plain.
export const GRADUATES_STYLES = ['plain', 'cap', 'stickers', 'polaroids', 'cover'] as const;
export type GraduatesStyle = (typeof GRADUATES_STYLES)[number];

export const GALLERY_LAYOUTS = ['grid', 'masonry', 'carousel', 'featured'] as const;

export const GALLERY_SHAPES = ['round', 'square', 'rectangle', 'roundedSquare'] as const;

const columns = z.number().int().min(1).max(3);

// The modules a feed module block may stand for (RSVP is its own block, feedRsvp).
export const FEED_MODULE_KEYS = ['wishbook', 'he_or_she', 'quiz_polls', 'schedule', 'wishlist', 'gallery'] as const;
export type FeedModuleKey = (typeof FEED_MODULE_KEYS)[number];

// One line on a phone.
export const FEED_PROMPT_MAX_LENGTH = 80;

// Pinned photos holds this many at most (spec, Feed sections).
export const FEED_PINNED_MAX_PHOTOS = 6;

// A photo the host uploaded for the feed (plan 7b): only an upload, never a theme or event photo. The image is
// imageRefSchema's media branch.
const pinnedPhotoSchema = z.object({ id: idSchema, image: z.object({ source: z.literal('media'), mediaId: idSchema }).strict() }).strict();

export const SECTION_DATA_SCHEMAS = {
    top: z.object({}).strict(),
    baby: z
        .object({ babyName: text, babyPhoto: imageRefSchema.optional(), babyMessage: text })
        .strict(),
    parentsPhoto: z
        .object({ parentsTitle: text, parentA: parentSchema, parentB: parentSchema, decoration: decorationSchema.optional() })
        .strict(),
    godparents: z
        .object({ godparentsTitle: text, godparents: z.array(namedPhotoSchema).max(20), decoration: decorationSchema.optional() })
        .strict(),
    parentsSimple: z
        .object({
            parentsTitle: text,
            parentAName: text,
            parentBName: text,
            godparentsTitle: text,
            godparents: z.array(z.object({ id: idSchema, name: text }).strict()).max(20),
            decoration: decorationSchema.optional(),
        })
        .strict(),
    invitation: z.object({ text }).strict(),
    date: z
        .object({
            iso: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
            displayStyle: z.enum(DATE_DISPLAY_STYLES),
            displayLanguage: z.enum(['el', 'en']),
            day: text,
            number: text,
            month: text,
            monthName: text,
            monthGenitive: text.optional(),
            monthNumber: text,
            time: text,
            yearLabel: text,
            yearShort: text,
            periodLabel: text.optional(),
        })
        .strict(),
    countdown: z
        .object({
            // The line above the numbers ("Ραντεβού σε...").
            label: text,
            numberStyle: z
                .object({ font: fontSchema.optional(), size: size.optional(), color: colorSchema.optional() })
                .strict()
                .optional(),
        })
        .strict(),
    locations: z
        .object({
            ceremony: text,
            ceremonyAddress: text,
            ceremonyMap: linkSchema,
            welcomeEnabled: z.boolean(),
            welcome: text,
            welcomeAddress: text,
            welcomeMap: linkSchema,
            note: text,
            reception: text,
            receptionAddress: text,
            receptionMap: linkSchema,
            desktopColumns: columns,
        })
        .strict(),
    parents: z.object({ parents: text, godparents: text }).strict(),
    rsvp: z
        .object({
            title: text,
            deadline: text,
            formStyle: z
                .object({
                    labelFont: fontSchema.optional(),
                    labelSize: size.optional(),
                    labelColor: colorSchema.optional(),
                    fieldBorderColor: colorSchema.optional(),
                    fieldBorderWidth: borderWidth.optional(),
                    fieldFillColor: colorSchema.optional(),
                    fieldRadius: z.number().min(0).max(100).optional(),
                    optionSelectedColor: colorSchema.optional(),
                    buttonBg: colorSchema.optional(),
                    buttonColor: colorSchema.optional(),
                    buttonFont: fontSchema.optional(),
                })
                .strict()
                .optional(),
        })
        .strict(),
    // accountHolder: sections saved before it have none, and draw no line for it.
    gift: z.object({ title: text, accountHolder: text.optional(), bank: text, iban: text }).strict(),
    accommodation: z
        .object({
            title: text,
            subtitle: text,
            items: z
                .array(
                    z
                        .object({
                            id: idSchema,
                            name: text,
                            address: text,
                            phone: shortTextSchema,
                            email: shortTextSchema,
                            website: linkSchema,
                            mapUrl: linkSchema,
                        })
                        .strict(),
                )
                .max(30),
            cardStyle: z
                .object({
                    borderWidth: borderWidth.optional(),
                    borderColor: colorSchema.optional(),
                    fillColor: colorSchema.optional(),
                })
                .strict()
                .optional(),
        })
        .strict(),
    program: z
        .object({
            title: text,
            items: z.array(z.object({ id: idSchema, time: shortTextSchema, label: text }).strict()).max(50),
            programStyle: programStyleSchema.optional(),
        })
        .strict(),
    programIcons: z
        .object({
            title: text,
            subtitle: text,
            items: z
                .array(
                    z
                        .object({ id: idSchema, time: shortTextSchema, label: text, description: text, icon: programIconSchema })
                        .strict(),
                )
                .max(50),
            programStyle: programStyleSchema.optional(),
        })
        .strict(),
    contact: z
        .object({ title: text, ...contactLinksSchema, iconStyle: iconStyleSchema.optional() })
        .strict(),
    gallery: z
        .object({
            title: text,
            images: z.array(imageRefSchema).max(10),
            layout: z.enum(GALLERY_LAYOUTS),
            shape: z.enum(GALLERY_SHAPES),
        })
        .strict(),
    faq: z
        .object({
            title: text,
            items: z.array(z.object({ id: idSchema, question: text, answer: text }).strict()).max(50),
            faqStyle: z
                .object({
                    questionFont: fontSchema.optional(),
                    questionSize: size.optional(),
                    questionColor: colorSchema.optional(),
                    answerFont: fontSchema.optional(),
                    answerSize: size.optional(),
                    answerColor: colorSchema.optional(),
                    borderWidth: borderWidth.optional(),
                    borderColor: colorSchema.optional(),
                    fillColor: colorSchema.optional(),
                })
                .strict()
                .optional(),
        })
        .strict(),
    blank: z.object({}).strict(),
    photo: z
        .object({ photo: imageRefSchema.optional(), imageY: z.number().min(0).max(100) })
        .strict(),
    coupleNames: z.object({ partnerAName: text, partnerBName: text }).strict(),
    ourStoryProposal: z
        .object({
            block1Title: text,
            block1Subtitle: text,
            block1Body: text,
            block2Title: text,
            block2Subtitle: text,
            block2Body: text,
        })
        .strict(),
    dressCode: z.object({ title: text, note: text, colors: z.array(colorSchema).max(12) }).strict(),
    coupleContact: z
        .object({
            title: text,
            partnerA: partnerContactSchema,
            partnerB: partnerContactSchema,
            iconStyle: iconStyleSchema.optional(),
        })
        .strict(),
    weddingSponsors: z
        .object({ sponsorsTitle: text, sponsors: z.array(namedPhotoSchema).max(20), decoration: decorationSchema.optional() })
        .strict(),
    graduates: z
        .object({
            title: text,
            style: z.enum(GRADUATES_STYLES).optional(),
            // Kept only so layouts saved before KAN-306 still read: the feed moves it to the cover on read.
            graduates: z.array(graduateSchema).max(GRADUATES_MAX).optional(),
        })
        .strict(),
    coupleProfiles: z
        .object({
            partnerA: coupleProfileSchema,
            partnerB: coupleProfileSchema,
            desktopColumns: columns,
            // The theme's ornament, drawn while neither partner has a photo (KAN-326).
            decoration: decorationSchema.optional(),
        })
        .strict(),
    coupleProfilesSimple: z
        .object({
            partnerA: partnerProfileSchema,
            partnerB: partnerProfileSchema,
            desktopColumns: columns,
            decoration: decorationSchema.optional(),
        })
        .strict(),
    weddingSponsorsSimple: z
        .object({ sponsorsTitle: text, sponsorsNames: text, decoration: decorationSchema.optional() })
        .strict(),
    // Like a custom section: its frames are photoFrame elements. It starts with one.
    photoFrame: z.object({}).strict(),
    footer: z
        .object({ text, textColor: colorSchema.optional(), font: fontSchema.optional(), link: linkSchema })
        .strict(),
    // The feed's own blocks (customizable feed, KAN-242). They store no data: they draw the
    // event's live cover and title, details and countdown, and RSVP. Only their
    // style and text styles live in the document. The cover alone holds a Graduation event's
    // graduates, which replace the banner (KAN-306).
    // textColor: the host's one colour for the block's text (KAN-279); without it the text follows the page.
    feedCover: z
        .object({
            graduates: z.array(graduateSchema).max(GRADUATES_MAX).optional(),
            framePhoto: coverFramePhotoSchema.optional(),
            textColor: colorSchema.optional(),
            // How the theme writes the names under its photo; a new event's title takes it. Set by a theme switch.
            titleStyle: textStyleSchema.optional(),
            // The same for the "&" between two names, with the space above and below it.
            joinerStyle: textStyleSchema.optional(),
        })
        .strict(),
    feedDetails: z.object({}).strict(),
    feedRsvp: z.object({}).strict(),
    // A module's compact block on the feed (plan 7c): its icon, name and a button that opens the tool. Added from the
    // Add section sheet's Premium tiles, Save my date events only. Stores which module.
    feedModule: z
        .object({
            module: z.enum(FEED_MODULE_KEYS),
            // How the theme draws its schedule's heading and stops; a new event's Schedule block takes it. Set by a theme switch.
            titleStyle: textStyleSchema.optional(),
            programStyle: programStyleSchema.optional(),
        })
        .strict(),
    // Feed mode's own sections (the Invitation | Feed switch): short, in the app's own look, free on every feed plan.
    // The schedule draws the event's own sessions and Boy or Girl the event's own vote, so they store nothing.
    feedSchedule: z.object({ textColor: colorSchema.optional() }).strict(),
    feedPrompt: z.object({ text: z.string().max(FEED_PROMPT_MAX_LENGTH), textColor: colorSchema.optional() }).strict(),
    feedHeOrShe: z.object({ textColor: colorSchema.optional() }).strict(),
    // A small row of photos the host uploads just for it (KAN-261).
    feedPinned: z.object({ photos: z.array(pinnedPhotoSchema).max(FEED_PINNED_MAX_PHOTOS) }).strict(),
    // The game an uploaded design draws (KAN-363). Nothing without such a design.
    game: z.object({}).strict(),
} as const;

export type SectionType = keyof typeof SECTION_DATA_SCHEMAS;

export const SECTION_TYPES = Object.keys(SECTION_DATA_SCHEMAS) as SectionType[];

// Sections whose fields can follow the invitation's event.
export const LINKABLE_SECTION_TYPES: ReadonlySet<SectionType> = new Set([
    'top', 'coupleNames', 'baby', 'date', 'rsvp', 'program', 'programIcons', 'locations', 'photo',
]);

// Sections that may appear more than once in one invitation.
export const MULTI_INSTANCE_SECTION_TYPES: ReadonlySet<SectionType> = new Set(['blank', 'photo', 'photoFrame', 'feedModule']);

// The feed's own blocks, in their default order. Never offered in the invitation editor.
export const FEED_SECTION_TYPES = ['feedCover', 'feedDetails', 'feedRsvp'] as const satisfies readonly SectionType[];
export type FeedSectionType = (typeof FEED_SECTION_TYPES)[number];

export function isFeedSectionType(type: SectionType): type is FeedSectionType {
    return (FEED_SECTION_TYPES as readonly SectionType[]).includes(type);
}

// Feed mode's sections. Drawn under the stories in Feed mode, or above the posts on the one page; never in the invitation.
export const FEED_MODE_SECTION_TYPES = ['feedSchedule', 'feedPrompt', 'feedHeOrShe', 'feedPinned'] as const satisfies readonly SectionType[];
export type FeedModeSectionType = (typeof FEED_MODE_SECTION_TYPES)[number];

export function isFeedModeSectionType(type: SectionType): type is FeedModeSectionType {
    return (FEED_MODE_SECTION_TYPES as readonly SectionType[]).includes(type);
}

// A Save my date section: not one of the feed's fixed blocks, Feed mode's sections or a module block.
export function isSaveMyDateSectionType(type: SectionType): boolean {
    return !isFeedSectionType(type) && !isFeedModeSectionType(type) && type !== 'feedModule';
}

const DESIGN_TEXT_NAME = /^[a-zA-Z][\w-]{0,60}$/;
export const MAX_DESIGN_TEXT = 2000;

// The name in "texts.hint", or null for the path of anything else.
export function designTextName(path: string): string | null {
    const name = path.startsWith('texts.') ? path.slice('texts.'.length) : '';
    return DESIGN_TEXT_NAME.test(name) ? name : null;
}

function sectionSchemaFor<T extends SectionType>(type: T) {
    return z
        .object({
            id: idSchema,
            type: z.literal(type),
            name: shortTextSchema,
            visible: z.boolean(),
            // Hidden by a theme switch because the new theme has no such section. Switching to a
            // theme that has one shows it again; showing it by hand clears the mark.
            hiddenByTheme: z.literal(true).optional(),
            locked: z.boolean(),
            // The customizable feed: signed-out visitors see a lock in its place, and the public read sends a stub
            // (guestwall-be FeedLayoutRules.forPublic). Never on the feed's cover, details or RSVP.
            membersOnly: z.boolean().optional(),
            data: SECTION_DATA_SCHEMAS[type],
            // What the host wrote over an uploaded design's own words, by their name in it (KAN-363). Empty: the host
            // took them out. Kept through a switch to another theme.
            texts: z.record(z.string().regex(DESIGN_TEXT_NAME), z.string().max(MAX_DESIGN_TEXT)).optional(),
            textStyles: z.record(z.string().max(200), textStyleSchema),
            elements: z.array(elementSchema).max(100),
            style: sectionStyleSchema,
            // Only on LINKABLE_SECTION_TYPES.
            link: eventLinkSchema.optional(),
        })
        .strict();
}

const sectionUnion = z.discriminatedUnion(
    'type',
    SECTION_TYPES.map((type) => sectionSchemaFor(type)) as unknown as [
        ReturnType<typeof sectionSchemaFor<SectionType>>,
        ...ReturnType<typeof sectionSchemaFor<SectionType>>[],
    ],
);

export type InvitationSection = {
    [T in SectionType]: z.infer<ReturnType<typeof sectionSchemaFor<T>>>;
}[SectionType];

export const sectionSchema = sectionUnion.superRefine((section, ctx) => {
    for (const path of Object.keys(section.textStyles)) {
        // A host may colour a design's words and leave them as they are, so nothing is stored under the path.
        if (designTextName(path) === null && typeof resolveTextField(section.data, path) !== 'string') {
            ctx.addIssue({ code: 'custom', path: ['textStyles', path], message: 'Style for a field that does not exist' });
        }
    }
    const breaks = section.elements.filter((element) => element.kind === 'columnBreak').length;
    const fullWidth = section.elements.some((element) => element.kind === 'text' && element.fullWidth);
    if (section.type !== 'blank' && (breaks > 0 || fullWidth)) {
        ctx.addIssue({ code: 'custom', path: ['elements'], message: 'Columns are only allowed in custom sections' });
    }
    if (breaks > 1) {
        ctx.addIssue({ code: 'custom', path: ['elements'], message: 'Only one column break per section' });
    }
    if (section.link && !LINKABLE_SECTION_TYPES.has(section.type)) {
        ctx.addIssue({ code: 'custom', path: ['link'], message: 'This section cannot follow the event' });
    }
}) as unknown as z.ZodType<InvitationSection>;

// Finds the value a text style path points at. A list segment matches the
// id of an item in that list, so styles follow items when they move.
export function resolveTextField(data: unknown, path: string): unknown {
    let current: unknown = data;
    for (const segment of path.split('.')) {
        if (Array.isArray(current)) {
            current = current.find((item) => isRecord(item) && item.id === segment);
        } else if (isRecord(current) && Object.hasOwn(current, segment)) {
            current = current[segment];
        } else {
            return undefined;
        }
    }
    return current;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
