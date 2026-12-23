// The fixed names a print design uses. Kept in one file so the schema, the templates and the
// renderers share them without importing each other.

export const PRINT_PRODUCTS = ['banner', 'rollup', 'poster', 'stickers'] as const;
export type PrintProduct = (typeof PRINT_PRODUCTS)[number];

export const PRINT_LOOKS = ['plain', 'cap', 'stickers', 'polaroids', 'cover', 'blank'] as const;
export type PrintLook = (typeof PRINT_LOOKS)[number];

export const STICKER_VARIANTS = ['photo', 'decoration'] as const;
export type StickerVariant = (typeof STICKER_VARIANTS)[number];

export const COLOR_ROLES = ['background', 'surface', 'ink', 'accent', 'soft', 'white'] as const;
export type ColorRole = (typeof COLOR_ROLES)[number];

export const PALETTE_KEYS = ['event', 'navy', 'burgundy', 'forest', 'mono', 'rose', 'sky'] as const;
export type PaletteKey = (typeof PALETTE_KEYS)[number];

// The laurel joins once the photo frame (#445) is on staging.
export const DECORATION_KINDS = ['cap', 'diploma', 'books', 'champagne', 'star', 'confetti'] as const;
export type DecorationKind = (typeof DECORATION_KINDS)[number];

// The first OFL set with Greek. The final set is approved with the template renders (KAN-310).
export const FONT_KEYS = ['noto-sans', 'noto-serif', 'gfs-didot', 'comfortaa'] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const PHOTO_FRAMES = ['rect', 'rounded', 'circle', 'polaroid'] as const;
export type PhotoFrame = (typeof PHOTO_FRAMES)[number];
