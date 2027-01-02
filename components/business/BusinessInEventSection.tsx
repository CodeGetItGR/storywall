'use client';

import { useTranslations } from 'next-intl';

import { BusinessArt } from '@/components/business/BusinessArt';
import { BusinessHeading } from '@/components/business/BusinessHeading';
import { TOOL_ART } from '@/components/vendorPages/art/toolArt';
import type { BusinessEventTool } from '@/lib/business';

// The tools the vendor's type gets inside each event, with the drawings from the vendor pages. Not links: each tool
// lives inside an event.
export function BusinessInEventSection({ tools }: { tools: BusinessEventTool[] }) {
    const t = useTranslations('BusinessPage.inEvent');
    const toolName = useToolName();

    return (
        <section aria-labelledby="business-in-event-title" className="flex flex-col gap-3">
            {/* Heading */}
            <BusinessHeading id="business-in-event-title">{t('title')}</BusinessHeading>

            {/* Tools */}
            <ul className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 lg:grid-cols-1">
                {tools.map((tool) => (
                    <li key={tool} className="flex min-w-0 flex-col gap-2 rounded-[1.125rem] bg-surface-muted/60 p-3 lg:flex-row lg:items-center lg:gap-3 lg:px-3.5 lg:py-2.5">
                        <BusinessArt art={TOOL_ART[tool]} size="tool" />
                        <span className="text-[13px] leading-tight font-semibold text-ink lg:text-sm">{toolName(tool)}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

// A tool's name as the event's vendor page calls it.
function useToolName() {
    const tVendors = useTranslations('Vendors');
    return (tool: BusinessEventTool): string => {
        switch (tool) {
            case 'proAlbum':
                return tVendors('me.proTitle');
            case 'sneakPeek':
                return tVendors('sneakPeek.title');
            case 'prints':
                return tVendors('prints.title');
            case 'schedule':
                return tVendors('me.tools.schedule');
            case 'announce':
                return tVendors('me.tools.announcement');
            case 'rsvpReport':
                return tVendors('me.tools.rsvpReport');
            case 'shareLinks':
                return tVendors('me.tools.qr');
            case 'liveRequests':
                return tVendors('me.tools.liveRequests');
        }
    };
}
