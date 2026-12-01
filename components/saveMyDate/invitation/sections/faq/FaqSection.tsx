import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { FaqItem } from '@/components/saveMyDate/invitation/sections/faq/FaqItem';
import { HintedValue } from '@/components/saveMyDate/invitation/sections/HintedValue';
import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { faqItemHasContent, visibleItems } from '@/lib/invitation/listContent';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import { faqVars } from '@/lib/invitation/sectionCss';
import type { InvitationSection } from '@/lib/invitation/sections';

type FaqSectionProps = {
    section: Extract<InvitationSection, { type: 'faq' }>;
    contrast: TextContrast;
    ctx: RenderContext;
};

export function FaqSection({ section, contrast, ctx }: FaqSectionProps) {
    const { data } = section;

    return (
        <div className="section-inner">
            {/* Title */}
            <SectionText section={section} path="title" value={data.title} tag="h2" contrast={contrast} ctx={ctx} />
            {/* Questions */}
            <div className="faq-list" style={faqVars(data, contrast, ctx)}>
                {visibleItems(data.items, faqItemHasContent, ctx).map((item) => (
                    <FaqItem
                        key={item.id}
                        question={<HintedValue section={section} path={`items.${item.id}.question`} value={item.question} contrast={contrast} ctx={ctx} />}
                        answer={<HintedValue section={section} path={`items.${item.id}.answer`} value={item.answer} contrast={contrast} ctx={ctx} tag="div" />}
                        editing={ctx.renderText !== undefined}
                    />
                ))}
            </div>
            {/* Elements */}
            <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
        </div>
    );
}
