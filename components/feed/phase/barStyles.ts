import { cn } from '@/lib/utils';

// KAN-320: the phone bar's shared look, for the event's bar and the business page's bar.

// The bar's room above the phone's home indicator.
export const BAR_WRAPPER = 'px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]';

// The bar itself; it slides away while hidden.
export function barNavClass(hidden: boolean) {
    return cn(
        'flex items-center justify-between rounded-full bg-white/95 px-1.5 py-1 font-sans shadow-[0_6px_24px_rgba(0,0,0,0.16)] backdrop-blur-sm transition-[opacity,transform] duration-300 ease-out',
        hidden ? 'pointer-events-none translate-y-4 opacity-0' : 'translate-y-0 opacity-100',
    );
}

// A plain round button.
export const BAR_ROUND = 'flex size-11 shrink-0 items-center justify-center rounded-full focus-ring transition-colors hover:bg-surface-muted';

// An empty spot as wide as a round button, so the middle button keeps the bar's centre when a side has one fewer.
export const BAR_SPACER = 'size-11 shrink-0';

// The big round middle button's slot: as tall as the other items, so the bar stays slim.
export const BAR_RAISED_SLOT = 'relative h-11 w-14 shrink-0';

// The big round middle button: centred on the bar's middle line, so it sticks out the same above and below it, with a
// ring in the bar's colour (KAN-344; was B1, standing on the bottom line).
export const BAR_RAISED =
    'absolute top-1/2 left-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-(image:--logo) text-white shadow-md ring-4 ring-white focus-ring';
