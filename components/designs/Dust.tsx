import { memo } from 'react';

import { specksOf } from '@/lib/designs/runtime/dust';

// Gold specks that rise over the section they stand in, seen and never touched. With movement off design.css hides them. It is
// an <aside> because no design has one: another <div>, and the section's own "div:last-of-type" would mean this one.
export const Dust = memo(function Dust({ section }: { section: string }) {
    return (
        <aside className="dz_dust" aria-hidden="true">
            <div>
                {specksOf(section).map(({ left, size, seconds, ahead }, index) => (
                    <i
                        key={index}
                        style={{ left: `${left}%`, width: size, height: size, animationDuration: `${seconds}s`, animationDelay: `-${ahead}s` }}
                    />
                ))}
            </div>
        </aside>
    );
});
