import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type FeedCoverTop, FeedTopFrame, type FeedTopParts, type FeedTopProps, PLAIN_PARTS } from '@/components/feed/layout/FeedTopFrame';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { defaultFeedLayout, feedFrame } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import type { FeedTopArt } from '@/lib/feedTopArt';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

afterEach(cleanup);

const prompt = { ...SAMPLE_SECTIONS.feedPrompt, id: 'p' } as InvitationSection;
const feedSectionOf = () => <span>prompt</span>;
const moduleOf = (section: InvitationSection) => <span>module {section.id}</span>;

function renderFrame(mode: FeedPageMode) {
    const layout = defaultFeedLayout();
    const frame = { ...feedFrame(layout, { ended: false }), feed: [prompt] };
    const view = { frame, sections: layout.sections } as unknown as FeedTopView;
    render(
        <FeedTopFrame
            view={view}
            mode={mode}
            parts={PLAIN_PARTS}
            cover={<span>cover</span>}
            stories={<span>stories</span>}
            rsvp={<span>rsvp</span>}
            feedSection={feedSectionOf}
            dateRow={<span>date</span>}
        />,
    );
    return Array.from(document.body.querySelectorAll('span'), (node) => node.textContent);
}

describe('FeedTopFrame', () => {
    it('draws the invitation: cover, the middle and RSVP, without a switch, stories, the date row or feed sections', () => {
        expect(renderFrame('invitation')).toEqual(['cover', 'rsvp']);
    });

    it('draws the feed: cover, stories, the date row, then the feed sections, with no switch under the cover', () => {
        expect(renderFrame('feed')).toEqual(['cover', 'stories', 'date', 'prompt']);
    });

    it("draws one page with the date row, in today's order, the feed sections right above the posts", () => {
        expect(renderFrame('single')).toEqual(['cover', 'stories', 'date', 'rsvp', 'prompt']);
    });

    it.each(['feed', 'single'] as const)('draws the bar under the cover, then the stories, then the date row, in %s mode', (mode) => {
        const layout = defaultFeedLayout();
        const view = { frame: feedFrame(layout, { ended: false }), sections: layout.sections } as unknown as FeedTopView;
        render(
            <FeedTopFrame
                view={view}
                mode={mode}
                parts={PLAIN_PARTS}
                cover={<span>cover</span>}
                stories={<span>stories</span>}
                rsvp={null}
                dateRow={<p>date-row</p>}
                bar={<p>top-bar</p>}
            />,
        );
        const text = document.body.textContent ?? '';
        expect(text).toBe('covertop-barstoriesdate-row');
    });

    it('draws no bar and no date row on the Invitation', () => {
        const layout = defaultFeedLayout();
        const view = { frame: feedFrame(layout, { ended: false }), sections: layout.sections } as unknown as FeedTopView;
        render(
            <FeedTopFrame
                view={view}
                mode="invitation"
                parts={PLAIN_PARTS}
                cover={<span>cover</span>}
                stories={null}
                rsvp={null}
                dateRow={<p>date-row</p>}
                bar={<p>top-bar</p>}
            />,
        );
        expect(screen.queryByText('top-bar')).toBeNull();
        expect(screen.queryByText('date-row')).toBeNull();
    });

    it("lays the pencil and the switch over the invitation's cover, and nowhere else", () => {
        const layout = defaultFeedLayout();
        const view = { frame: feedFrame(layout, { ended: false }), sections: layout.sections } as unknown as FeedTopView;
        const draw = (mode: FeedPageMode) => {
            const { unmount } = render(
                <FeedTopFrame view={view} mode={mode} parts={PLAIN_PARTS} cover={<span>cover</span>} coverRow={<p>cover-row</p>} stories={null} rsvp={null} />,
            );
            const row = screen.queryByText('cover-row');
            const box = screen.getByText('cover').closest('div');
            const result = { sameBox: row !== null && row.parentElement === box?.closest('.relative'), drawn: row !== null };
            unmount();
            return result;
        };
        expect(draw('invitation')).toEqual({ sameBox: true, drawn: true });
        expect(draw('feed').drawn).toBe(false);
        expect(draw('single').drawn).toBe(false);
    });

    it("draws a Graduation event's row in the date row's place, in both modes (KAN-306)", () => {
        const layout = defaultFeedLayout();
        const view = { frame: feedFrame(layout, { ended: false }), sections: layout.sections } as unknown as FeedTopView;
        const draw = (mode: FeedPageMode, graduatesRow: () => ReactNode) => {
            render(
                <FeedTopFrame
                    view={view}
                    mode={mode}
                    parts={PLAIN_PARTS}
                    cover={<span>cover</span>}
                    stories={<span>stories</span>}
                    rsvp={null}
                    dateRow={<span>date</span>}
                    graduatesRow={graduatesRow}
                />,
            );
            const texts = Array.from(document.body.querySelectorAll('span'), (node) => node.textContent);
            cleanup();
            return texts;
        };
        const graduates = () => <span>graduates row</span>;
        expect(draw('invitation', graduates)).toEqual(['cover', 'graduates row']);
        expect(draw('feed', graduates)).toEqual(['cover', 'stories', 'graduates row']);
        expect(draw('feed', () => null)).toEqual(['cover', 'stories', 'date']);
        expect(draw('invitation', () => null)).toEqual(['cover']);
    });

    it('draws RSVP where the host put it on Save my date, in Invitation mode only', () => {
        const document = defaultFeedLayout();
        const [cover, details, rsvp] = document.sections;
        const faq = { ...(SAMPLE_SECTIONS.faq as InvitationSection), id: 'faq' };
        const moved = { ...document, sections: [cover, details, rsvp, faq] };
        const frame = feedFrame(moved, { ended: false, rsvpMoves: true });
        const view = { frame, sections: moved.sections } as unknown as FeedTopView;
        const draw = (mode: FeedPageMode) => {
            render(
                <FeedTopFrame
                    view={view}
                    mode={mode}
                    parts={PLAIN_PARTS}
                    cover={<span>cover</span>}
                    stories={<span>stories</span>}
                    rsvp={<span>rsvp</span>}
                />,
            );
            const order = ['cover', 'stories', 'rsvp'].filter((text) => screen.queryByText(text));
            cleanup();
            return order;
        };
        expect(draw('invitation')).toEqual(['cover', 'rsvp']);
        expect(draw('feed')).toEqual(['cover', 'stories']);
    });

    it('draws a module block with its part, and nothing without one', () => {
        const document = defaultFeedLayout();
        const block = { id: 'm', type: 'feedModule', visible: true, props: { module: 'quiz_polls' } } as unknown as InvitationSection;
        document.sections.splice(2, 0, block);
        const frame = feedFrame(document, { ended: false });
        const view = { frame, sections: document.sections } as unknown as FeedTopView;
        const frameWith = (moduleBlock?: (section: InvitationSection) => ReactNode) => (
            <FeedTopFrame
                view={view}
                mode="invitation"
                parts={PLAIN_PARTS}
                cover={<span>cover</span>}
                stories={null}
                rsvp={null}
                moduleBlock={moduleBlock}
            />
        );
        const { rerender } = render(frameWith(moduleOf));
        expect(screen.getByText('module m')).toBeTruthy();
        rerender(frameWith(undefined));
        expect(screen.queryByText('module m')).toBeNull();
    });
});

const coverWith = (topArt: FeedTopArt | null) => <span>{topArt?.src ?? 'no art'}</span>;

describe("the theme's top illustration", () => {
    const layout = defaultFeedLayout();
    const ctx = { theme: SAMPLE_THEME, media: (id: string) => `/${id}` };
    const view = { frame: feedFrame(layout, { ended: false }), sections: layout.sections, ctx } as unknown as FeedTopView;
    const coverOf = (mode: FeedPageMode) => {
        render(<FeedTopFrame view={view} mode={mode} parts={PLAIN_PARTS} cover={coverWith} stories={null} rsvp={null} />);
        return document.querySelector('span')?.textContent;
    };

    it.each<[FeedPageMode, string]>([
        ['invitation', '/m-main-art'],
        ['feed', 'no art'],
        ['single', 'no art'],
    ])('goes to the cover in %s mode: %s', (mode, shown) => {
        expect(coverOf(mode)).toBe(shown);
    });
});

describe('the cover block', () => {
    const layout = defaultFeedLayout();
    const ctx = { theme: SAMPLE_THEME, media: (id: string) => `/${id}` };
    const view = { frame: feedFrame(layout, { ended: false }), sections: layout.sections, ctx } as unknown as FeedTopView;

    it("goes to the cover with the top's context and what edit mode adds (KAN-306)", () => {
        const cover = vi.fn<(topArt: FeedTopArt | null, section: InvitationSection, top: FeedCoverTop) => ReactNode>(() => <span>cover</span>);
        const onAddGraduate = vi.fn();
        render(<FeedTopFrame view={view} mode="feed" parts={PLAIN_PARTS} cover={cover} coverTools={{ onAddGraduate }} stories={null} rsvp={null} />);
        expect(cover).toHaveBeenCalledWith(null, view.frame.cover, { ctx, onAddGraduate });
    });

    it('gives the cover only the context without edit mode', () => {
        const cover = vi.fn<(topArt: FeedTopArt | null, section: InvitationSection, top: FeedCoverTop) => ReactNode>(() => <span>cover</span>);
        render(<FeedTopFrame view={view} mode="feed" parts={PLAIN_PARTS} cover={cover} stories={null} rsvp={null} />);
        expect(cover).toHaveBeenCalledWith(null, view.frame.cover, { ctx });
    });
});

// KAN-246: the join link's page for a guest with no account.
const signedOutBase = defaultFeedLayout();
const signedOutLayout = {
    ...signedOutBase,
    sections: [
        signedOutBase.sections[0],
        { ...SAMPLE_SECTIONS.countdown, id: 'countdown' },
        { ...SAMPLE_SECTIONS.faq, id: 'faq' },
        ...signedOutBase.sections.slice(1),
    ] as InvitationSection[],
};
const locked = (after: string | null) => (after === null ? <span>lock top</span> : after === 'countdown' ? <span>lock after countdown</span> : null);
const drawMiddleId = (section: InvitationSection) => <span>{section.id}</span>;
const signedOutParts = { ...PLAIN_PARTS, invitation: drawMiddleId };

describe('the signed-out page', () => {
    const view = { frame: feedFrame(signedOutLayout, { ended: false }), sections: signedOutLayout.sections } as unknown as FeedTopView;

    function draw(mode: FeedPageMode) {
        render(
            <FeedTopFrame
                view={view}
                mode={mode}
                signedOut
                parts={signedOutParts}
                cover={<span>cover</span>}
                stories={null}
                rsvp={null}
                dateRow={<span>date</span>}
                locked={locked}
            />,
        );
        return Array.from(document.body.querySelectorAll('span'), (node) => node.textContent);
    }

    it('draws the date row under the cover, and each lock after the block before it', () => {
        expect(draw('invitation')).toEqual(['cover', 'date', 'lock top', 'countdown', 'lock after countdown', 'faq']);
    });

    it('draws the date row and the locks on one page too', () => {
        expect(draw('single')).toEqual(['cover', 'date', 'lock top', 'countdown', 'lock after countdown', 'faq']);
    });
});

// The line an invitation ends with ("Made with StoryWall") is part of its last section, on that section's background.
const boxed: FeedTopParts = {
    ...PLAIN_PARTS,
    block: (section, content, endLine) => (
        <div key={section.id} data-box={section.id}>
            {content}
            {endLine}
        </div>
    ),
    invitation: (section, endLine) => (
        <div key={section.id} data-box={section.id}>
            {endLine}
        </div>
    ),
    native: (content) => <div data-box="page">{content}</div>,
};
const sectionOf = (type: 'faq' | 'countdown', visible = true) => ({ ...(SAMPLE_SECTIONS[type] as InvitationSection), id: type, visible });
const moduleSection = { id: 'module', type: 'feedModule', visible: true, props: { module: 'quiz_polls' } } as unknown as InvitationSection;
const nothing = () => null;
const graduatesTiles = () => <span>graduates</span>;

describe('the closing line', () => {
    const sections = defaultFeedLayout().sections;
    const cover = sections.find((section) => section.type === 'feedCover')!;
    const rsvp = sections.find((section) => section.type === 'feedRsvp')!;

    // Which box the line is in, with these sections between the cover and the end.
    function boxOfLine(middle: InvitationSection[], props: Partial<FeedTopProps> = {}, lastRsvp: InvitationSection | null = null) {
        cleanup();
        const view = { frame: { cover, middle, rsvp: lastRsvp, feed: [] }, sections: [cover, ...middle] } as unknown as FeedTopView;
        render(
            <FeedTopFrame
                view={view}
                mode="invitation"
                parts={boxed}
                cover={<span>cover</span>}
                stories={null}
                rsvp={<span>rsvp</span>}
                moduleBlock={moduleOf}
                endLine={<p>made with</p>}
                {...props}
            />,
        );
        const lines = screen.queryAllByText('made with');
        expect(lines.length).toBeLessThanOrEqual(1);
        return lines[0]?.closest('[data-box]')?.getAttribute('data-box') ?? null;
    }

    it('is inside the last section, whatever it is and wherever the host moved it', () => {
        expect(boxOfLine([rsvp, sectionOf('faq')])).toBe('faq');
        expect(boxOfLine([sectionOf('faq'), rsvp])).toBe(rsvp.id);
        expect(boxOfLine([rsvp, sectionOf('faq'), moduleSection])).toBe('module');
        expect(boxOfLine([sectionOf('faq')], {}, rsvp)).toBe(rsvp.id);
    });

    it('skips a section guests do not get: hidden in edit mode, or with nothing to draw', () => {
        expect(boxOfLine([sectionOf('countdown'), sectionOf('faq', false)])).toBe('countdown');
        expect(boxOfLine([sectionOf('faq'), rsvp], { rsvp: null })).toBe('faq');
        expect(boxOfLine([sectionOf('faq')], { rsvp: null }, rsvp)).toBe('faq');
        expect(boxOfLine([sectionOf('faq'), moduleSection], { moduleBlock: nothing })).toBe('faq');
    });

    it('is inside the cover when nothing follows it, and under the graduates when only they do', () => {
        expect(boxOfLine([])).toBe(cover.id);
        expect(boxOfLine([], { graduatesRow: graduatesTiles })).toBe('page');
        expect(document.body.textContent).toBe('covergraduatesmade with');
    });

    it('is only on the Invitation', () => {
        expect(boxOfLine([sectionOf('faq')], { mode: 'feed' })).toBeNull();
        expect(boxOfLine([sectionOf('faq')], { mode: 'single' })).toBeNull();
    });

    it('follows the content of a block drawn straight on the page', () => {
        const view = { frame: { cover, middle: [], rsvp, feed: [] }, sections: [cover, rsvp] } as unknown as FeedTopView;
        render(
            <FeedTopFrame
                view={view}
                mode="invitation"
                parts={PLAIN_PARTS}
                cover={<span>cover</span>}
                stories={null}
                rsvp={<span>rsvp</span>}
                endLine={<p>made with</p>}
            />,
        );
        expect(document.body.textContent).toBe('coverrsvpmade with');
        expect(screen.getByText('made with').closest('.on-page')).toBeTruthy();
    });
});
