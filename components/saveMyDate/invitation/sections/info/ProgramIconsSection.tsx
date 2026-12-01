import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { ProgramRowIcon } from '@/components/saveMyDate/invitation/sections/info/ProgramRowIcon';
import { RowText } from '@/components/saveMyDate/invitation/sections/RowText';
import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { programItemHasContent, visibleItems } from '@/lib/invitation/listContent';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import { programVars } from '@/lib/invitation/sectionCss';
import type { InvitationSection } from '@/lib/invitation/sections';

type ProgramIconsSectionProps = {
    section: Extract<InvitationSection, { type: 'programIcons' }>;
    contrast: TextContrast;
    ctx: RenderContext;
};

function edgeClass(index: number, count: number) {
    if (index === 0) return ' is-first';
    return index === count - 1 ? ' is-last' : '';
}

// The day's schedule with an icon for each moment.
export function ProgramIconsSection({ section, contrast, ctx }: ProgramIconsSectionProps) {
    const { data } = section;
    const items = visibleItems(data.items, programItemHasContent, ctx);
    const path = (id: string, field: string) => `items.${id}.${field}`;

    return (
        <div className="section-inner program-icons-section">
            {/* Header */}
            <SectionText section={section} path="title" value={data.title} tag="h2" contrast={contrast} ctx={ctx} />
            <SectionText section={section} path="subtitle" value={data.subtitle} tag="p" className="program-icons-subtitle" contrast={contrast} ctx={ctx} />
            {/* Timeline */}
            <div className="program-icons-list" style={programVars(data.programStyle, contrast, ctx)}>
                {items.map((item, index) => {
                    const hasDescription = Boolean(item.description || ctx.hint?.(section, path(item.id, 'description')));
                    return (
                        <div key={item.id} className="program-icons-item">
                            <div className="program-icons-time">
                                <RowText section={section} path={path(item.id, 'time')} value={item.time} ctx={ctx} />
                            </div>
                            <div className={`program-icons-node-cell${edgeClass(index, items.length)}`}>
                                <div className="program-icons-node">
                                    <span className="program-icons-icon">
                                        {/* An empty row's automatic icon follows its hint, as the sample row's did */}
                                        <ProgramRowIcon icon={item.icon} label={item.label || (ctx.hint?.(section, path(item.id, 'label')) ?? '')} ctx={ctx} />
                                    </span>
                                </div>
                            </div>
                            <div className="program-icons-copy">
                                <div className="program-icons-label">
                                    <RowText section={section} path={path(item.id, 'label')} value={item.label} ctx={ctx} />
                                </div>
                                {hasDescription && (
                                    <div className="program-icons-description">
                                        <RowText section={section} path={path(item.id, 'description')} value={item.description} ctx={ctx} />
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            {/* Schedule note: the host's only */}
            {ctx.scheduleNote?.(section.id)}
            {/* Elements */}
            <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
        </div>
    );
}
