import { SetupIcon } from '@/components/feed/setup/SetupIcon';
import { SetupTick } from '@/components/feed/setup/SetupTick';
import { cn } from '@/lib/utils';

// What an extra's tile draws, free or not: its icon and name, and the tick once it is picked.
export function SetupTileFace({ name, icon, checked }: { name: string; icon: string; checked: boolean }) {
    return (
        <>
            <SetupIcon
                src={icon}
                alt={name}
                className={cn('size-7 transition-transform motion-reduce:transition-none lg:size-8', checked && 'lg:scale-110')}
            />
            <span className="max-w-full wrap-anywhere hyphens-auto">{name}</span>
            {checked && (
                <SetupTick
                    checked
                    className="absolute top-1 left-[calc(50%+0.5rem)] size-4.5 lg:top-1.5 lg:right-1.5 lg:left-auto lg:size-5 [&>svg]:size-2.5 lg:[&>svg]:size-3"
                />
            )}
        </>
    );
}
