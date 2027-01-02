import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { COUNT_WHEELS } from '@/lib/site/socialFeed/countWheels';
import { cn } from '@/lib/utils';

// A number that counts up like an odometer. Its last digits are the number itself, so it stands still right.
export function CountUp({ index, number }: { index: number; number: string }) {
    return (
        <b
            className={cn(
                SITE_SERIF,
                'relative mx-auto mt-0 mb-1 block w-fit bg-none text-[62px] leading-[1.02] font-normal tracking-[-.02em] min-[901px]:text-[72px]',
            )}
        >
            <span className="sr-only">{number}</span>
            <FeedLoop aria-hidden="true" as="span" className="mx-0 my-[-.13em] flex justify-center tabular-nums" play="COUNT_FADE">
                {COUNT_WHEELS[index].map(({ digits, starts, className }) => (
                    <span
                        className="block h-[1.3em] overflow-hidden mask-[linear-gradient(transparent,#000_16%,#000_84%,transparent)]"
                        key={className + digits}
                    >
                        <FeedLoop as="span" className="block" play={['wheel', starts]}>
                            {[...digits].map((digit, turn) => (
                                <span
                                    className={cn('block h-[1.3em] bg-clip-text text-center leading-[1.3em] text-transparent', className)}
                                    key={turn}
                                >
                                    {digit}
                                </span>
                            ))}
                        </FeedLoop>
                    </span>
                ))}
            </FeedLoop>
        </b>
    );
}
