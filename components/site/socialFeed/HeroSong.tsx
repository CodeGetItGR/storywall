import { useTranslations } from 'next-intl';

const COLUMN = 'block border-l-[.2cqw] border-white/40 pl-[1.4cqw] first:border-l-0 first:pl-0';

function NoteDrawing({ className }: { className: string }) {
    return (
        <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 70 80">
            <circle cx="13" cy="64" r="12.5" />
            <circle cx="56" cy="51" r="12.5" />
            <path d="M16 62V19q0-5 5-6.5l17-5.5v14l-13 4.5V62z" />
            <path d="M59.5 27.5h9V51h-9z" />
            <path d="M56 0h6v8h8v6h-8v8h-6v-8h-8V8h8z" />
        </svg>
    );
}

// A song a guest asked for.
export function HeroSong() {
    const t = useTranslations('SiteSocialFeed.hero.song');
    const when = [
        { name: t('day'), value: '04' },
        { name: t('month'), value: '10' },
        { name: t('time'), value: t('hour') },
    ];

    return (
        <div className="absolute top-[38.6%] left-[37.9%] h-[46.6cqw] w-[68.3cqw] -translate-1/2 -rotate-13 overflow-hidden rounded-[4cqw] bg-[linear-gradient(145deg,#a8486f_0%,#e35d5c_38%,#fb7f50_65%,#fdb35c_100%)] p-[2.9cqw] text-white shadow-[4cqw_6cqw_7cqw_-1cqw_rgba(40,50,60,.3)]">
            {/* Date and time */}
            <div className="flex gap-[1.4cqw] pt-[.8cqw]">
                {when.map(({ name, value }) => (
                    <span className={COLUMN} key={name}>
                        <small className="block text-[1.9cqw] leading-[1.1]">{name}</small>
                        <b className="block text-[3.7cqw] leading-[1.15] font-extrabold whitespace-nowrap">{value}</b>
                    </span>
                ))}
            </div>
            {/* Song */}
            <p className="mt-[4.2cqw] w-[38cqw] text-[3.3cqw] leading-[1.36] font-semibold">{t('text')}</p>
            <small className="mt-[1cqw] block text-[2.5cqw] leading-[1.2] text-white/75">{t('ago')}</small>
            <NoteDrawing className="absolute top-[15.5cqw] right-[5.2cqw] w-[12.7cqw]" />
            <NoteDrawing className="absolute top-[14cqw] left-[24cqw] w-[19cqw] opacity-8" />
            {/* Button */}
            <span className="absolute right-[3.2cqw] bottom-[3.4cqw] flex h-[6.7cqw] items-center gap-[1.4cqw] rounded-full border-[.2cqw] border-white/35 bg-white/15 px-[2.8cqw] text-[2.7cqw] leading-none font-semibold whitespace-nowrap">
                <NoteDrawing className="w-[2.6cqw]" />
                {t('open')}
                <span aria-hidden="true">→</span>
            </span>
        </div>
    );
}
