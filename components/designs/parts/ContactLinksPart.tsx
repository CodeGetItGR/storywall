import { Fragment } from 'react';

import { ContactHint } from '@/components/saveMyDate/invitation/sections/contact/ContactHint';
import { contactEditLink, ContactIcon, contactLabel } from '@/components/saveMyDate/invitation/sections/contact/ContactIcons';
import type { ContactPerson, ContactSection } from '@/lib/designs/values/contact';
import { contactIconKeys } from '@/lib/invitation/contactLinks';
import type { RenderContext } from '@/lib/invitation/render';

type ContactLinksPartProps = { section: ContactSection; person: ContactPerson; ctx: RenderContext };

// The ways to reach someone, each an icon. While the host edits all six are there, the empty ones faint, and a tap opens
// the one link, as on any other theme (ContactIcons).
export function ContactLinksPart({ section, person: { partner, name, fields }, ctx }: ContactLinksPartProps) {
    const editLink = contactEditLink(ctx, section, fields, partner);
    const icons = contactIconKeys(fields, Boolean(editLink));
    // A host without that tool only tries things out (HostProof): a tap would call someone.
    const isStill = Boolean(ctx.renderText);
    return (
        <>
            {/* Icons */}
            {icons.length > 0 && (
                <div className="dz_buttons">
                    {icons.map(({ key, href }) => {
                        const label = contactLabel(ctx.labels, key);
                        const icon = <ContactIcon name={key} />;
                        if (editLink || isStill) {
                            const drawn = (
                                <span data-part="icon" className="dz_icon" data-empty={href ? undefined : true}>
                                    {icon}
                                </span>
                            );
                            return <Fragment key={key}>{editLink ? editLink(key, drawn, label) : drawn}</Fragment>;
                        }
                        const whose = name.trim() ? `${label}, ${name.trim()}` : label;
                        return (
                            <a
                                key={key}
                                href={href}
                                target="_blank"
                                rel="noopener"
                                title={label}
                                aria-label={whose}
                                data-part="icon"
                                className="dz_icon"
                            >
                                {icon}
                            </a>
                        );
                    })}
                </div>
            )}
            {/* The host's hint while none is filled in */}
            <ContactHint section={section} fields={fields} ctx={ctx} path={partner ? `${partner}.phone` : 'phone'} />
        </>
    );
}
