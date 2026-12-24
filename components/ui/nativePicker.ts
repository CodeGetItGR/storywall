import { cn } from '@/lib/utils';

// A native date or time input in the app's look. The native look is turned off: Android draws its picker arrow at the
// field's very edge, ignoring padding, where a rounded corner cuts it off. On touch screens our own icon takes its
// place; desktop browsers keep their own picker icon, which respects the padding.
export const NATIVE_PICKER_RESET = cn(
    'relative w-full appearance-none pr-6 pointer-coarse:pr-11',
    // On touch screens the browser's own picker button is stretched invisibly over the whole field,
    // so a tap anywhere still opens the picker and only our icon shows.
    'pointer-coarse:[&::-webkit-calendar-picker-indicator]:absolute pointer-coarse:[&::-webkit-calendar-picker-indicator]:inset-0 pointer-coarse:[&::-webkit-calendar-picker-indicator]:h-auto pointer-coarse:[&::-webkit-calendar-picker-indicator]:w-auto pointer-coarse:[&::-webkit-calendar-picker-indicator]:opacity-0',
);
export const NATIVE_PICKER_ICON = 'pointer-events-none absolute top-1/2 right-4 hidden size-4 -translate-y-1/2 text-ink-muted pointer-coarse:block';
