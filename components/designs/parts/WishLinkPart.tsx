import { AppLink } from '@/components/ui/AppLink';

// To all the wishes, on the wishbook's page.
export function WishLinkPart({ href, label }: { href: string; label: string }) {
    return (
        <AppLink href={href} data-part="button" className="dz_button dz_wish-link">
            {label}
        </AppLink>
    );
}
