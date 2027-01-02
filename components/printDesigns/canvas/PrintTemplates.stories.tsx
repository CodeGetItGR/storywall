import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PrintTemplatePreview } from '@/components/printDesigns/canvas/PrintTemplatePreview';
import { usePrintFonts } from '@/hooks/usePrintFonts';
import { SAMPLE_CONTEXT, SAMPLE_GRADUATES } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import type { PrintLook, StickerVariant } from '@/lib/printDesigns/keys';
import { printSize, type PrintSizeKey } from '@/lib/printDesigns/printSpecs';
import { buildTemplate } from '@/lib/printDesigns/templates';

// Each sample graduate's photo: its file in .storybook/assets/graduation and that file's height (all are 900 wide).
const FILES = [
    ['m1', 1, 1125],
    ['m2', 2, 1125],
    ['m4', 3, 1125],
    ['m5', 4, 1125],
    ['m6', 5, 900],
] as const;
const PHOTO_URLS = Object.fromEntries(FILES.map(([id, file]) => [`media:${id}`, `/storybook-assets/graduation/grad-${file}.webp`]));
const PHOTOS = Object.fromEntries(FILES.map(([id, , height]) => [`media:${id}`, { width: 900, height, orientation: 1 }]));
const EVENT_COLORS = { page: '#faf7f2', card: '#ffffff', text: '#1f2937', primary: '#3b5bdb' };

type Args = { size: PrintSizeKey; look: PrintLook; variant?: StickerVariant };

function Renders({ size, look, variant }: Args) {
    const fonts = usePrintFonts();
    const spec = printSize(size);
    const counts = spec.product === 'stickers' ? [1] : [1, 2, 5];
    if (!fonts.ready) return null;
    return (
        <div className="grid gap-6 p-4 sm:grid-cols-3">
            {/* Renders */}
            {counts.map((count) => {
                const graduates = SAMPLE_GRADUATES.filter((g) => g.photo).map((g, i) => ({ ...g, ticked: i < count }));
                const ticked = graduates.filter((g) => g.ticked).length;
                const doc = {
                    version: 1 as const,
                    product: spec.product,
                    size,
                    look,
                    ...(variant ? { variant } : {}),
                    palette: 'event' as const,
                    edited: false,
                    graduates,
                    items: buildTemplate({ look, spec, variant, ticked }),
                };
                return (
                    <PrintTemplatePreview
                        key={count}
                        doc={doc}
                        fonts={fonts}
                        eventColors={EVENT_COLORS}
                        photos={PHOTOS}
                        photoUrls={PHOTO_URLS}
                        resolve={SAMPLE_CONTEXT}
                        label={`${look} ${size} ${count}`}
                        className="w-full shadow"
                    />
                );
            })}
        </div>
    );
}

const meta: Meta<typeof Renders> = { title: 'PrintDesigns/Templates', component: Renders, tags: ['visual-desktop-only'] };
export default meta;
type Story = StoryObj<typeof Renders>;

export const PlainBanner: Story = { args: { size: 'banner-200x100', look: 'plain' }, tags: ['visual-desktop-only'] };
export const CapBanner: Story = { args: { size: 'banner-200x100', look: 'cap' }, tags: ['visual-desktop-only'] };
export const StickersBanner: Story = { args: { size: 'banner-200x100', look: 'stickers' }, tags: ['visual-desktop-only'] };
export const PolaroidsBanner: Story = { args: { size: 'banner-200x100', look: 'polaroids' }, tags: ['visual-desktop-only'] };
export const CoverBanner: Story = { args: { size: 'banner-200x100', look: 'cover' }, tags: ['visual-desktop-only'] };
export const PlainWideBanner: Story = { args: { size: 'banner-150x50', look: 'plain' }, tags: ['visual-desktop-only'] };
export const CapWideBanner: Story = { args: { size: 'banner-150x50', look: 'cap' }, tags: ['visual-desktop-only'] };
export const StickersWideBanner: Story = { args: { size: 'banner-150x50', look: 'stickers' }, tags: ['visual-desktop-only'] };
export const PolaroidsWideBanner: Story = { args: { size: 'banner-150x50', look: 'polaroids' }, tags: ['visual-desktop-only'] };
export const CoverWideBanner: Story = { args: { size: 'banner-150x50', look: 'cover' }, tags: ['visual-desktop-only'] };
export const PlainRollup: Story = { args: { size: 'rollup-85x200', look: 'plain' }, tags: ['visual-desktop-only'] };
export const CapRollup: Story = { args: { size: 'rollup-85x200', look: 'cap' }, tags: ['visual-desktop-only'] };
export const StickersRollup: Story = { args: { size: 'rollup-85x200', look: 'stickers' }, tags: ['visual-desktop-only'] };
export const PolaroidsRollup: Story = { args: { size: 'rollup-85x200', look: 'polaroids' }, tags: ['visual-desktop-only'] };
export const CoverRollup: Story = { args: { size: 'rollup-85x200', look: 'cover' }, tags: ['visual-desktop-only'] };
export const PlainPoster: Story = { args: { size: 'poster-50x70', look: 'plain' }, tags: ['visual-desktop-only'] };
export const CapPoster: Story = { args: { size: 'poster-50x70', look: 'cap' }, tags: ['visual-desktop-only'] };
export const StickersPoster: Story = { args: { size: 'poster-50x70', look: 'stickers' }, tags: ['visual-desktop-only'] };
export const PolaroidsPoster: Story = { args: { size: 'poster-50x70', look: 'polaroids' }, tags: ['visual-desktop-only'] };
export const CoverPoster: Story = { args: { size: 'poster-50x70', look: 'cover' }, tags: ['visual-desktop-only'] };
export const BlankPoster: Story = { args: { size: 'poster-a3', look: 'blank' }, tags: ['visual-desktop-only'] };
export const PlainRoundPhoto: Story = { args: { size: 'sticker-round-60', look: 'plain', variant: 'photo' }, tags: ['visual-desktop-only'] };
export const CapRoundPhoto: Story = { args: { size: 'sticker-round-60', look: 'cap', variant: 'photo' }, tags: ['visual-desktop-only'] };
export const CapRoundDecoration: Story = { args: { size: 'sticker-round-60', look: 'cap', variant: 'decoration' }, tags: ['visual-desktop-only'] };
export const StickersRoundDecoration: Story = {
    args: { size: 'sticker-round-60', look: 'stickers', variant: 'decoration' },
    tags: ['visual-desktop-only'],
};
export const PolaroidsSquarePhoto: Story = {
    args: { size: 'sticker-square-50', look: 'polaroids', variant: 'photo' },
    tags: ['visual-desktop-only'],
};
export const CoverSquarePhoto: Story = { args: { size: 'sticker-square-50', look: 'cover', variant: 'photo' }, tags: ['visual-desktop-only'] };
export const CoverSquareDecoration: Story = {
    args: { size: 'sticker-square-50', look: 'cover', variant: 'decoration' },
    tags: ['visual-desktop-only'],
};
