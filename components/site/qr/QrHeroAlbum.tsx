import { ProtectedImage } from '@/components/common/ProtectedImage';
import { Loop } from '@/components/site/shared/motion/Loop';
import type { Locale } from '@/i18n/config';
import { HERO_FLIGHT_MOVES, HERO_LANDED_MOVES, heroAlbumMove } from '@/lib/site/motion/qr';
import { ALBUM_GRID, qrPicture } from '@/lib/site/qr';
import { siteScreen } from '@/lib/site/screens';

// In the order they arrive: right and left of a row, then the row above.
const PHOTOS = [
    { name: 'photo-hug', row: 1, column: 1 },
    { name: 'photo-first-dance', row: 1, column: 0 },
    { name: 'photo-father', row: 0, column: 1 },
    { name: 'photo-laugh', row: 0, column: 0 },
] as const;

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

// The photos of the album screen, moving. Lies over the hero's phone, on the same screen: the photos start two rows
// down and come up as new ones land. When it rests it is the screen itself, with the four new photos in place.
export function QrHeroAlbum({ alt, locale, sizes }: { alt: string; locale: Locale; sizes: string }) {
    const screen = siteScreen('gallery', locale);
    const top = ALBUM_GRID.top[locale];
    const height = screen.height - top;
    const cell = { width: percent(ALBUM_GRID.cell, screen.width), height: percent(ALBUM_GRID.cell, height) };

    return (
        <div aria-hidden="true" className="[container-type:inline-size] absolute inset-0">
            {/* The phone's screen, below the album's own header */}
            <div className="absolute inset-[2.9cqw] overflow-hidden rounded-[14.1cqw]">
                <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ top: `${(top / screen.width) * 94.2}cqw` }}>
                    <Loop
                        className="absolute inset-x-0 top-0"
                        move={heroAlbumMove((ALBUM_GRID.pitch / height) * 100)}
                        style={{ aspectRatio: `${screen.width}/${height}` }}
                    >
                        <ProtectedImage
                            alt={alt}
                            className="absolute inset-0 size-full object-cover object-bottom"
                            height={screen.height}
                            priority
                            sizes={sizes}
                            src={screen.src}
                            width={screen.width}
                        />
                        {PHOTOS.map(({ name, row, column }, index) => (
                            <Loop
                                className="absolute rounded-[7.5%] bg-cover"
                                key={name}
                                move={HERO_LANDED_MOVES[index]}
                                style={{
                                    ...cell,
                                    left: percent(ALBUM_GRID.lefts[column], screen.width),
                                    top: percent(row * ALBUM_GRID.pitch, height),
                                    backgroundImage: `url(${qrPicture(name)})`,
                                }}
                            />
                        ))}
                    </Loop>
                </div>
            </div>
            {/* The photos on their way */}
            {PHOTOS.map(({ name, column }, index) => (
                <Loop
                    className="absolute aspect-square rounded-[5%] bg-white p-[.7cqw] shadow-[0_10px_22px_-8px_rgba(70,40,30,.5)]"
                    key={name}
                    move={HERO_FLIGHT_MOVES[index]}
                    style={{
                        width: `${(ALBUM_GRID.cell / screen.width) * 94.2}cqw`,
                        left: `${2.9 + (ALBUM_GRID.lefts[column] / screen.width) * 94.2}cqw`,
                        top: `${2.9 + (top / screen.width) * 94.2}cqw`,
                    }}
                >
                    <div className="size-full rounded-[4%] bg-cover" style={{ backgroundImage: `url(${qrPicture(name)})` }} />
                </Loop>
            ))}
        </div>
    );
}
