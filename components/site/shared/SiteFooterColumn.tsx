import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import type { SiteLink } from '@/lib/site/links';
import { cn } from '@/lib/utils';

type SiteFooterColumnProps = {
    heading: string;
    headingClassName: string;
    links: (SiteLink & { label: string })[];
};

// One list of links. A page that is not live keeps its name, without a link.
export function SiteFooterColumn({ heading, headingClassName, links }: SiteFooterColumnProps) {
    return (
        <div className="min-w-0">
            <p className={headingClassName}>{heading}</p>
            <ul className="flex flex-col gap-1.75">
                {links.map(({ key, href, label }) => (
                    <li key={key}>
                        {href ? (
                            <SiteAnchor className={cn('inline-block py-1 hover:text-[#f26c6e] min-[901px]:py-0', SITE_FOCUS)} href={href}>
                                {label}
                            </SiteAnchor>
                        ) : (
                            <span className="inline-block py-1 min-[901px]:py-0">{label}</span>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
