import { SongIcon } from '@/components/site/home/SongIcon';

export type SongCardCopy = { date: string; month: string; time: string; clock: string; text: string; ago: string; action: string };

// The notice of a new song. Every size is a share of its width.
export function SongCard({ copy }: { copy: SongCardCopy }) {
    return (
        <div className="[container-type:inline-size]">
            <div className="relative flex aspect-[368/246] flex-col overflow-hidden rounded-[7cqw] bg-[linear-gradient(150deg,#b3435f_0%,#ee6352_34%,#ff7e4f_64%,#ffb558_100%)] px-[5cqw] pt-[5.5cqw] text-white shadow-[0_7cqw_12cqw_-5cqw_rgba(70,40,30,.5)]">
                {/* When */}
                <div className="flex gap-[2.4cqw]">
                    {[
                        [copy.date, '04'],
                        [copy.month, '10'],
                        [copy.time, copy.clock],
                    ].map(([label, value]) => (
                        <span className="border-l border-white/50 pl-[2.4cqw] first:border-0 first:pl-0" key={label}>
                            <span className="block text-[3.4cqw] leading-[1.2] font-medium uppercase">{label}</span>
                            <b className="block text-[6.6cqw] leading-[1.05]">{value}</b>
                        </span>
                    ))}
                </div>
                {/* Song */}
                <p className="mt-[5cqw] w-[56cqw] text-[5.6cqw] leading-[1.25] font-semibold">{copy.text}</p>
                <span className="mt-[1.6cqw] text-[3.8cqw] leading-none opacity-80">{copy.ago}</span>
                <SongIcon className="absolute top-[21cqw] right-[7cqw] size-[20cqw]" strokeWidth={2.4} />
                {/* Link */}
                <span className="absolute right-[4cqw] bottom-[4.5cqw] flex items-center gap-[1.8cqw] rounded-full border border-white/40 bg-white/15 px-[3.4cqw] py-[2cqw] text-[4.6cqw] leading-none font-semibold whitespace-nowrap">
                    <SongIcon className="size-[4.6cqw]" />
                    {copy.action} →
                </span>
            </div>
        </div>
    );
}
