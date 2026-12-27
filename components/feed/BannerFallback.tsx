import { AddCoverPhotoLink } from '@/components/feed/AddCoverPhotoLink';

type BannerFallbackProps = {
    actionHref?: string;
    actionLabel?: string;
};

export function BannerFallback({ actionHref, actionLabel }: BannerFallbackProps) {
    return (
        <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(180deg,#fffaf7_0%,#f8efe9_42%,#c8bbb3_72%,#6f6864_100%)]">
            <div
                className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(255,255,255,0.72),rgba(255,255,255,0)_28%),radial-gradient(circle_at_78%_18%,rgba(255,167,116,0.22),rgba(255,167,116,0)_34%)]"
                aria-hidden="true"
            />
            <div
                className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(80,72,68,0.22)_46%,rgba(46,41,39,0.56)_100%)]"
                aria-hidden="true"
            />
            {/* Add cover photo: beside the Edit pencil where the invitation has it over the cover */}
            {actionHref && actionLabel && (
                <AddCoverPhotoLink
                    href={actionHref}
                    label={actionLabel}
                    className="absolute top-4 left-4 z-10 md:group-has-[[data-feed-cover-pencil]]/cover:left-16"
                />
            )}
        </div>
    );
}
