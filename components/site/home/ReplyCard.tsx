import { SceneArt } from '@/components/site/home/SceneArt';

export type ReplyCardCopy = { name: string; ago: string; answer: string };

// A guest's answer to the invitation. Every size is a share of its width.
export function ReplyCard({ copy }: { copy: ReplyCardCopy }) {
    return (
        <div className="[container-type:inline-size]">
            <div className="flex aspect-[358/130] items-center gap-[4cqw] rounded-[5.5cqw] bg-[linear-gradient(170deg,#fdfcfa,#f6f3ee)] pl-[8.5cqw] shadow-[0_8cqw_13cqw_-6cqw_rgba(70,50,40,.5)]">
                {/* Photo */}
                <span className="block w-[21cqw] shrink-0 overflow-hidden rounded-full">
                    <SceneArt art="guest-theodora" />
                </span>
                {/* Answer */}
                <span className="block">
                    <span className="block text-[5.6cqw] leading-[1.25] font-semibold text-[#1f2140]">{copy.name}</span>
                    <span className="block text-[4.9cqw] leading-[1.25] text-[#8b8b90]">{copy.ago}</span>
                    <span className="mt-[.8cqw] flex items-center gap-[3.4cqw] rounded-full bg-[#d9f3dc] px-[5cqw] py-[1.8cqw] text-[6cqw] leading-[1.15] font-semibold whitespace-nowrap text-[#1b7a36]">
                        <svg
                            className="size-[5.4cqw]"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.6"
                            viewBox="0 0 24 24"
                        >
                            <path d="M4 13l5.5 5.5L20.5 6" />
                        </svg>
                        {copy.answer}
                    </span>
                </span>
            </div>
        </div>
    );
}
