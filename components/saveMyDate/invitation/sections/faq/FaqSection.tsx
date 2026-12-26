import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { FaqItem } from '@/components/saveMyDate/invitation/sections/faq/FaqItem';
import { RowText } from '@/components/saveMyDate/invitation/sections/RowText';
import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { faqItemHasContent, visibleItems } from '@/lib/invitation/listContent';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import { faqVars, onCard } from '@/lib/invitation/sectionCss';
import type { InvitationSection } from '@/lib/invitation/sections';

type FaqSectionProps = {
    section: Extract<InvitationSection, { type: 'faq' }>;
    contrast: TextContrast;
    ctx: RenderContext;
};

export function FaqSection({ section, contrast, ctx }: FaqSectionProps) {
    const { data } = section;
    const card = onCard(data.faqStyle?.fillColor, ctx);

    return (
        <div className="section-inner">
            {/* Title */}
            <SectionText section={section} path="title" value={data.title} tag="h2" contrast={contrast} ctx={ctx} />
            {/* Questions */}
            <div className="faq-list" style={faqVars(data, contrast, ctx)}>
                {visibleItems(data.items, faqItemHasContent, ctx).map((item) => (
                    <FaqItem
                        key={item.id}
                        editing={Boolean(ctx.renderText)}
                        question={<RowText section={section} path={`items.${item.id}.question`} value={item.question} ctx={card} />}
                        answer={<RowText section={section} path={`items.${item.id}.answer`} value={item.answer} ctx={card} />}
                    />
                ))}
            </div>
            {/* Elements */}
            <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
        </div>
    );
}
