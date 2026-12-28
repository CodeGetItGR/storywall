import { InvitationText } from '@/components/saveMyDate/invitation/InvitationText';
import { useFitTextWidth } from '@/hooks/useFitTextWidth';
import { hostTextStyle } from '@/lib/designs/textStyle';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type GiftSection = Extract<InvitationSection, { type: 'gift' }>;
type GiftDetailsFieldsProps = { section: GiftSection; ctx: RenderContext };

// The account a section keeps, typed in its place while the host edits, as guests see it (GiftDetailsPart).
export function GiftDetailsFields({ section, ctx }: GiftDetailsFieldsProps) {
    const number = useFitTextWidth<HTMLDivElement>();
    const { accountHolder, bank, iban } = section.data;
    const field = (path: 'accountHolder' | 'bank' | 'iban', value: string) => (
        <InvitationText
            render={ctx.renderText}
            target={{ kind: 'field', sectionId: section.id, path }}
            value={value}
            hint={ctx.hint?.(section, path)}
            tag="div"
            className="text-block"
            style={hostTextStyle(section.textStyles[path])}
        />
    );
    return (
        <>
            {/* Who and which bank. A section saved before it asked for the name has no line for it */}
            {accountHolder !== undefined && (
                <div data-part="message" className="dz_message">
                    {field('accountHolder', accountHolder)}
                </div>
            )}
            <div data-part="message" className="dz_message">
                {field('bank', bank)}
            </div>
            {/* The number */}
            <div ref={number} data-part="message" className="dz_message dz_iban">
                {field('iban', iban)}
            </div>
            {/* The guests' button */}
            {iban.trim() && (
                <button type="button" inert data-part="button" className="dz_button">
                    {ctx.labels.copy}
                </button>
            )}
        </>
    );
}
