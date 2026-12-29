import type { ReactNode } from 'react';

import { LinkPart } from '@/components/designs/parts/LinkPart';
import { InvitationText } from '@/components/saveMyDate/invitation/InvitationText';
import { hostTextStyle } from '@/lib/designs/textStyle';
import type { StaySection } from '@/lib/designs/values/stay';
import { emailTextHref, phoneTextHref } from '@/lib/invitation/contactLinks';
import { stayMapUrl } from '@/lib/invitation/listContent';
import { websiteUrl } from '@/lib/invitation/mapLinks';
import type { RenderContext } from '@/lib/invitation/render';

type Stay = StaySection['data']['items'][number];
type StayLinksPartProps = { section: StaySection; stay: Stay; ctx: RenderContext };

const BUTTON = { 'data-part': 'button', className: 'dz_button' } as const;

export const hasStayLinks = (stay: Stay): boolean => Boolean(stay.phone.trim() || stay.email.trim() || websiteUrl(stay.website) || stayMapUrl(stay));

// The ways to reach a place to stay. A host types the phone and the email in their place, and a tap on a button opens its
// link, as on any other theme (AccommodationSection).
export function StayLinksPart({ section, stay, ctx }: StayLinksPartProps) {
    const { id: itemId, name, address, phone, email, website, mapUrl } = stay;
    const place = name.trim() || address.trim();
    const isTyped = ctx.renderText !== undefined;

    const detail = (field: 'phone' | 'email', value: string, href: string): ReactNode => {
        const isEmpty = !value.trim();
        const path = `items.${itemId}.${field}`;
        const style = hostTextStyle(section.textStyles[path]);
        const target = { kind: 'field' as const, sectionId: section.id, path };
        const hint = ctx.hint?.(section, path);
        if (isEmpty && !isTyped && !hint) return null;
        const text = (
            <InvitationText render={ctx.renderText} target={target} value={value} hint={hint} tag="span" className="text-block" style={style} />
        );
        // For the host who types it, it looks as it will to guests. What isn't one number or one address is no link.
        const Way = isTyped || !href ? 'span' : 'a';
        const link = Way === 'a' ? { href } : {};
        return (
            <Way {...link} data-part={href || isEmpty ? 'link' : undefined} className="dz_link">
                {text}
            </Way>
        );
    };
    const button = (field: 'website' | 'mapUrl', value: string, href: string, label: string): ReactNode => {
        const tool = ctx.canvasTools?.linkButton;
        if (tool) return tool({ kind: 'stay', sectionId: section.id, itemId, field, value, label }, 'dz_button', 'button');
        // A host without that tool only tries things out (HostProof): a tap would leave the page.
        if (isTyped) return href && <span {...BUTTON}>{label}</span>;
        return href && <LinkPart href={href} label={label} place={place} />;
    };

    return (
        <div className="dz_ways">
            {/* Phone and email */}
            {detail('phone', phone, phoneTextHref(phone))}
            {detail('email', email, emailTextHref(email))}
            {/* Website and map */}
            {button('website', website, websiteUrl(website), ctx.labels.website)}
            {button('mapUrl', mapUrl, stayMapUrl(stay), ctx.labels.map)}
        </div>
    );
}
