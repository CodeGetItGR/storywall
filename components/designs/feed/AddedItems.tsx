import { PartFrame } from '@/components/designs/parts/PartFrame';
import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import type { InvitationElement } from '@/lib/invitation/elements';
import type { RenderContext } from '@/lib/invitation/render';

// The photos, link buttons, texts and empty space a host added to a section, in the design's colours and fonts.
export function AddedItems({ elements, ctx }: { elements: InvitationElement[]; ctx: RenderContext }) {
    return (
        <PartFrame>
            <InvitationElements elements={elements} contrast="normal" ctx={ctx} />
        </PartFrame>
    );
}
