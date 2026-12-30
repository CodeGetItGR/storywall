import type { ReactNode } from 'react';

import { SitePhone, type SiteScreen } from '@/components/site/shared/SitePhone';
import { SCENE_PHONE_SIZES } from '@/lib/site/home/scene';
import { cn } from '@/lib/utils';

type ScenePhoneProps = {
    alt: string;
    // Left, top and width, in percent of the scene.
    at: readonly [left: number, top: number, width: number];
    // Moving parts over its screen, placed in percent of the screen.
    children?: ReactNode;
    className?: string;
    screen: SiteScreen;
};

// A phone standing in a scene.
export function ScenePhone({ alt, at: [left, top, width], children, className, screen }: ScenePhoneProps) {
    return (
        <div className={cn('absolute', className)} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%` }}>
            <SitePhone alt={alt} className="w-full" screen={screen} sizes={SCENE_PHONE_SIZES} />
            {children && (
                <div aria-hidden="true" className="[container-type:inline-size] pointer-events-none absolute inset-0">
                    <div className="absolute inset-[2.9cqw] overflow-hidden rounded-[14.1cqw]">{children}</div>
                </div>
            )}
        </div>
    );
}
