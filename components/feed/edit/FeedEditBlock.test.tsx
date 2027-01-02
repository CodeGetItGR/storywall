import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import en from '@/messages/en.json';

// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const section = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };

function renderBlock(props: Partial<ComponentProps<typeof FeedEditBlock>> = {}) {
    const actions = {
        onToggleVisible: vi.fn(),
        onDelete: vi.fn(),
        onSelect: vi.fn(),
    };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <DndContext>
                <SortableContext items={['dress']}>
                    <FeedEditBlock
                        section={section}
                        name="Dress code"
                        controls={{ canHide: true, canDelete: true, movable: true, canMoveUp: true, canMoveDown: false }}
                        actions={actions}
                        {...props}
                    >
                        <div>
                            <p>Black tie</p>
                            <button type="button">Play</button>
                            <a href="#map">Map</a>
                            <p data-smd-text="field:title" role="button">
                                <span>Title</span>
                            </p>
                        </div>
                    </FeedEditBlock>
                </SortableContext>
            </DndContext>
        </NextIntlClientProvider>,
    );
    return actions;
}

afterEach(cleanup);

const { sections } = en.InvitationEditor;
const toolNames = () => {
    const tools = document.querySelector('[data-feed-block-tools]') as HTMLElement;
    return within(tools)
        .queryAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));
};

describe('FeedEditBlock selection', () => {
    it('is selected by a tap anywhere on it, also on its own buttons and text', () => {
        const actions = renderBlock();
        for (const element of [screen.getByText('Black tie'), screen.getByRole('button', { name: 'Play' }), screen.getByText('Title')]) {
            fireEvent.click(element);
            expect(actions.onSelect).toHaveBeenLastCalledWith('dress');
        }
        expect(actions.onSelect).toHaveBeenCalledTimes(3);
    });

    it('is a tab stop, selected by keyboard focus', () => {
        const actions = renderBlock();
        const group = screen.getByRole('group', { name: 'Dress code' });
        expect(group).toHaveAttribute('tabindex', '0');
        act(() => group.focus());
        expect(actions.onSelect).toHaveBeenCalledWith('dress');
    });

    it('shows no tools and is not the current block until selected', () => {
        renderBlock();
        expect(toolNames()).toEqual([]);
        expect(screen.getByRole('group', { name: 'Dress code' })).not.toHaveAttribute('aria-current');
    });

    it('shows remove and the eye, then the drag handle, once selected; settings stay on the bar', () => {
        const actions = renderBlock({ selected: true });
        expect(screen.getByRole('group', { name: 'Dress code' })).toHaveAttribute('aria-current', 'true');
        expect(toolNames()).toEqual([sections.delete, sections.hide, sections.drag]);
        fireEvent.click(screen.getByRole('button', { name: sections.delete }));
        expect(actions.onDelete).toHaveBeenCalledExactlyOnceWith('dress');
        fireEvent.click(screen.getByRole('button', { name: sections.hide }));
        expect(actions.onToggleVisible).toHaveBeenCalledExactlyOnceWith('dress');
    });

    it('has no tools on the selected cover', () => {
        const cover = defaultFeedLayout().sections.find((item) => item.type === 'feedCover') as InvitationSection;
        renderBlock({
            selected: true,
            section: cover,
            name: 'Cover',
            controls: { canHide: false, canDelete: false, movable: false, canMoveUp: false, canMoveDown: false },
        });
        expect(toolNames()).toEqual([]);
    });

    it('shows the height bar only while selected', () => {
        renderBlock({ heightHandle: <span>height</span> });
        expect(screen.queryByText('height')).toBeNull();
        cleanup();
        renderBlock({ heightHandle: <span>height</span>, selected: true });
        expect(screen.getByText('height')).toBeTruthy();
    });

    it('draws every tool 32 px, with a 40 px tap area', () => {
        renderBlock({ selected: true });
        for (const name of [sections.delete, sections.hide, sections.drag]) {
            expect(screen.getByRole('button', { name })).toHaveClass('h-8', 'w-8', 'before:-inset-1', '[&_svg]:h-4');
        }
    });

    it("ends on the content's right edge, and sits inside a module block's card", () => {
        renderBlock();
        expect(document.querySelector('[data-feed-block-tools]')).toHaveClass('inset-x-4', 'top-3');
        cleanup();
        renderBlock({ section: feedModuleSection('quiz_polls', () => 'dress'), onCard: true });
        expect(document.querySelector('[data-feed-block-tools]')).toHaveClass('inset-x-7', 'top-3');
    });

    it('is busy while one of its photos uploads', () => {
        renderBlock({ uploading: true });
        expect(screen.getByRole('group', { name: 'Dress code' })).toHaveAttribute('aria-busy', 'true');
    });
});

describe('FeedEditBlock layout', () => {
    const [, details] = defaultFeedLayout().sections;

    it('adds no strip above a feed block: the tools float over its top', () => {
        renderBlock({ section: details, name: 'Details' });
        const block = screen.getByText('Black tie').parentElement?.parentElement as HTMLElement;
        expect(block.className).not.toContain('pt-14');
    });

    it('shows Hidden in the tools row, selected or not', () => {
        renderBlock({ section: { ...section, visible: false } });
        const tools = document.querySelector('[data-feed-block-tools]') as HTMLElement;
        expect(within(tools).getByText(en.InvitationEditor.sections.hidden)).toBeTruthy();
    });
});

describe('FeedEditBlock members only', () => {
    it('marks a members-only block in its tools', () => {
        renderBlock({ section: { ...section, membersOnly: true } });
        const tools = document.querySelector('[data-feed-block-tools]') as HTMLElement;
        expect(within(tools).getByText(en.FeedLayout.membersOnly)).toBeTruthy();
    });
});
