import { expect, it, vi } from 'vitest';

// A design made of files (KAN-363) brings code of its own. Edit mode of any other theme loads none of it.
const { loaded, note } = vi.hoisted(() => {
    const loaded: string[] = [];
    const note = (name: string) => () => {
        loaded.push(name);
        return { [name]: () => null };
    };
    return { loaded, note };
});
vi.mock('@/components/designs/DesignRoot', note('DesignRoot'));
vi.mock('@/components/designs/feed/FeedDesignSection', note('FeedDesignSection'));
vi.mock('@/components/designs/DesignCurtain', note('DesignCurtain'));
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: 'playpen', className: 'playpen' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));

it("loads no design's code with edit mode", { timeout: 60_000 }, async () => {
    await import('@/components/feed/edit/FeedEditTop');
    expect(loaded).toEqual([]);
});
