import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import { loadProofDesign, type ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import type { InvitationDocument } from '@/lib/invitation/document';

type StoryProps = { editing?: boolean; still?: boolean; start?: InvitationDocument };

// The sheets' painted edges and backgrounds are CSS pictures, which Storybook doesn't wait for, so they are fetched first.
async function loadDesign(): Promise<{ design: ProofDesign }> {
    const design = await loadProofDesign();
    await Promise.all(
        Object.values(design.urls).map((url) => {
            const image = new Image();
            image.src = url;
            return image.decode();
        }),
    );
    return { design };
}

const meta = {
    title: 'Designs/Circus troupe',
    component: DesignProofStory,
    parameters: { layout: 'fullscreen' },
    loaders: [loadDesign],
    render: (args, { loaded }) => <DesignProofStory {...args} design={(loaded as { design: ProofDesign }).design} />,
} satisfies Meta<typeof DesignProofStory>;

export default meta;
type Story = StoryObj<typeof meta>;

function DesignProofStory({ design, ...props }: StoryProps & { design?: ProofDesign }) {
    const lang = useLocale() === 'el' ? 'el' : 'en';
    if (!design) return null;
    return (
        // The sky above, which the first sheet's wet edge lies over
        <div style={{ paddingTop: 120, background: '#bfe4f1' }}>
            <DesignProof design={design} lang={lang} {...props} />
        </div>
    );
}

// Everything moving, as guests see it. Not pictured: no two moments are the same.
export const Moving: Story = { tags: ['visual-skip'] };

// The same with movement off. A part of it that is laid over the whole page stays in the design's own frame.
export const Still: Story = {
    args: { still: true },
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector<HTMLElement>('.dz_root')!;
        const cover = root.appendChild(document.createElement('i'));
        cover.style.cssText = 'position: absolute; inset: -3000px 0; z-index: 1';
        root.style.zIndex = '9999';
        const { left, top } = root.getBoundingClientRect();
        const isCovered = (y: number) => document.elementFromPoint(left + 20, y) === cover;
        // On the design, on its painted edge, and in the sky above that.
        expect([isCovered(top + 20), isCovered(top - 60), isCovered(top - 100)]).toEqual([true, true, false]);
        cover.remove();
        root.style.zIndex = '';
    },
};

function longNames(): InvitationDocument {
    const document = proofDocument();
    const [parents, godparents] = document.sections;
    if (parents.type === 'parentsPhoto') parents.data.parentA.name = 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου';
    if (godparents.type === 'godparents') godparents.data.godparents.push({ id: 'third', name: 'Γιώργος' });
    return document;
}

// A long name and a third godparent, whose card takes the first look again.
export const LongNamesAndThree: Story = { args: { still: true, start: longNames() } };

// The host types over a parent's name. A tap on it lands there whatever the design paints over it.
export const Typing: Story = {
    args: { editing: true, still: true },
    play: async ({ canvasElement }) => {
        const name = within(canvasElement).getByRole('button', { name: 'Σταύρος' });
        const paint = document.head.appendChild(document.createElement('style'));
        paint.textContent = `.dz-card, .dz-name { pointer-events: none }
            .dz-card { position: relative }
            .dz-card::after, .dz-sheet::after { content: ''; position: absolute; inset: 0 }`;
        name.scrollIntoView({ block: 'center' });
        const { left, top, width, height } = name.getBoundingClientRect();
        expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(name);
        paint.remove();
        await userEvent.click(name);
        const box = await within(canvasElement).findByRole('textbox');
        await userEvent.type(box, ' Μ.');
        await waitFor(() => expect(box).toHaveTextContent('Σταύρος Μ.'));
    },
};
