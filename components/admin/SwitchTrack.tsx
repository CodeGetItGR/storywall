import { cn } from '@/lib/utils';

// The switch as it looks. The button around it carries the state.
export function SwitchTrack({ checked }: { checked: boolean }) {
    return (
        <span
            className={cn(
                'block h-5 w-9 shrink-0 rounded-full border p-0.5 transition',
                checked ? 'border-primary/30 bg-primary' : 'border-border/60 bg-surface-muted',
            )}
        >
            <span className={cn('block h-4 w-4 rounded-full bg-white shadow-sm transition', checked && 'translate-x-4')} />
        </span>
    );
}
