// The setup wizard's shared looks.

export const FIELD_LABEL = 'block min-w-0 text-[13.5px] font-semibold text-ink-muted';

export const FIELD_INPUT =
    'mt-1 block w-full min-w-0 rounded-[14px] border-[1.5px] border-[#e4dfda] bg-white px-3.5 py-3 text-base font-normal text-ink outline-none placeholder:text-ink-muted/80 focus:border-[#ff8f86] focus:ring-3 focus:ring-[#ff8f86]/20 disabled:bg-surface-muted disabled:opacity-70 aria-invalid:border-destructive';

// The name of a group of fields.
export const GROUP_TITLE = 'text-base leading-tight font-semibold text-ink';

// A picked tile, text or row.
export const PICKED = 'aria-checked:bg-[#fff0ec]';

// An extra's tile. On a phone it reaches the edge the sheet cuts at, so its focus ring goes inside.
export const EXTRA_TILE =
    'relative flex min-h-16 min-w-0 flex-col items-center gap-1.5 rounded-[14px] pt-2 pb-1.5 text-center text-[clamp(11px,3.05vw,12px)] leading-tight text-ink focus-ring transition-colors max-lg:-outline-offset-2 lg:min-h-23 lg:gap-2 lg:rounded-[18px] lg:pt-3.5 lg:pb-2.5 lg:text-[13px] lg:aria-checked:font-semibold';

export const ERROR_TEXT = 'text-sm font-medium text-destructive';

// The fields of a form, one under the other.
export const FORM_STACK = 'flex flex-col gap-3';

// The dashed button that opens the photo picker.
export const PHOTO_BUTTON =
    'flex min-h-21 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-[#d9cfc7] px-3 py-3 text-center text-[15px] leading-tight font-semibold text-ink transition-colors focus-within:outline-2 focus-within:outline-(--marketing-focus-ring) hover:bg-[#f6f4f3] has-disabled:cursor-default has-disabled:opacity-60';
