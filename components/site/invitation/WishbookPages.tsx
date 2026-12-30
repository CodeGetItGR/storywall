import type { InvitationText } from '@/components/site/invitation/richText';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

type Wish = { name: string; text: string };
const FIRST_PAGE = 4;
const PAGE = 'absolute inset-y-0 bg-[linear-gradient(90deg,#fbfaf7,#fff_30%,#f3f0ea)]';
const TITLE = 'text-[2.7cqw] leading-none after:mt-[1.6cqw] after:block after:h-[.25cqw] after:w-[4.6cqw] after:bg-[#e8c98a]';
const initials = (name: string) => name.split(' ').map((part) => part[0]);

// The printed wishbook, open: contents on the left, wishes on the right, fading into the card.
export function WishbookPages({ t }: { t: InvitationText }) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                SITE_SERIF,
                'absolute top-[7.4%] left-[5.8%] h-[78cqw] w-[94cqw] [mask-image:linear-gradient(90deg,#000_60%,transparent)] text-[#4a4540]',
            )}
        >
            {/* Contents */}
            <div className={cn(PAGE, 'left-0 w-[60%] rounded-l-[1cqw] px-[8cqw] pt-[8.4cqw] shadow-[-1cqw_2cqw_4cqw_-1cqw_rgba(60,40,30,.25)]')}>
                <p className={TITLE}>{t('extras.book.contents')}</p>
                {(t.raw('extras.book.chapters') as string[]).map((chapter, index) => (
                    <p className="flex justify-between border-b border-[#eee9e0] py-[1.45cqw] text-[1.4cqw] leading-none" key={chapter}>
                        <span>{chapter}</span>
                        <span className="text-[#a59d92]">{index + FIRST_PAGE}</span>
                    </p>
                ))}
            </div>
            {/* Wishes */}
            <div className={cn(PAGE, 'right-0 left-[60%] border-l border-[#d8d2c8] px-[4.4cqw] pt-[8.4cqw]')}>
                <p className={TITLE}>{t('extras.book.wishes')}</p>
                {(t.raw('extras.book.items') as Wish[]).map(({ name, text }) => (
                    <div className="mt-[4.2cqw] w-[20cqw]" key={name}>
                        <p className="flex items-center gap-[1cqw] text-[1.3cqw] leading-none">
                            <span className="grid size-[3.4cqw] place-items-center rounded-full bg-[#f7efe4] text-[1.1cqw] text-[#c0954a]">
                                {initials(name)}
                            </span>
                            {name}
                        </p>
                        <p className="mt-[1.2cqw] pl-[3cqw] text-[1.4cqw] leading-[1.35] italic">{text}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
