import { ProtectedImage } from '@/components/common/ProtectedImage';
import { Loop } from '@/components/site/shared/motion/Loop';
import { GUEST_FLASH_MOVES, GUEST_PHONE_MOVES } from '@/lib/site/motion/qr';
import { qrPicture } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

export type QrGuest = { alt: string; count: string; name: string; role: string };

type QrGuestPhoneProps = {
    className: string;
    face: string;
    guest: QrGuest;
    index: number;
    photosWord: string;
    picture: string;
    // The name tag on the phone's top edge instead of the bottom one; on a phone it is always at the bottom.
    tagClassName?: string;
};

// A guest's phone taking a photo, with who holds it.
export function QrGuestPhone({ className, face, guest, index, photosWord, picture, tagClassName }: QrGuestPhoneProps) {
    return (
        <Loop
            className={cn('absolute h-[43cqw] w-[22cqw] min-[901px]:h-[29cqw] min-[901px]:w-[14.4cqw]', className)}
            move={GUEST_PHONE_MOVES[index]}
            role="group"
        >
            {/* Phone */}
            <div className="absolute inset-0 overflow-hidden rounded-[4cqw] border-[.9cqw] border-[#15131a] bg-[#15131a] shadow-[0_24px_40px_-18px_rgba(70,30,40,.6)] min-[901px]:rounded-[2.2cqw] min-[901px]:border-[.4cqw]">
                <ProtectedImage
                    alt={guest.alt}
                    className="size-full object-cover"
                    height={664}
                    loading="lazy"
                    sizes="(max-width: 900px) 45vw, 310px"
                    src={qrPicture(picture)}
                    width={612}
                />
                <span
                    aria-hidden="true"
                    className="absolute bottom-[5%] left-1/2 aspect-square w-1/5 -translate-x-1/2 rounded-full bg-white/92 shadow-[0_0_0_2px_rgba(0,0,0,.18),0_0_0_4px_rgba(255,255,255,.75)] max-[900px]:hidden"
                />
                <Loop aria-hidden="true" className="absolute inset-0 bg-white" move={GUEST_FLASH_MOVES[index]} />
            </div>
            {/* Who holds it */}
            <div
                className={cn(
                    'absolute -bottom-3 left-1/2 z-2 flex -translate-x-1/2 items-center gap-1.25 rounded-full bg-white py-0.75 pr-2.25 pl-0.75 whitespace-nowrap shadow-[0_10px_22px_-10px_rgba(60,30,40,.5)] min-[901px]:-bottom-6 min-[901px]:gap-2 min-[901px]:py-1.25 min-[901px]:pr-3.25 min-[901px]:pl-1.25',
                    tagClassName,
                )}
            >
                <span
                    aria-hidden="true"
                    className="size-6 flex-none rounded-full bg-cover min-[901px]:size-7.5"
                    style={{ backgroundImage: `url(${qrPicture(face)})` }}
                />
                <p className="text-[min(12.5px,3.36cqw)] leading-[1.25] text-[#555] min-[901px]:text-[12px] min-[901px]:max-[1080px]:text-[11px]">
                    <span className="max-[900px]:sr-only">
                        <b className="text-[#141414]">{guest.name}</b> · {guest.role}
                    </span>
                    <span className="font-bold text-[#1b8a53] min-[901px]:block">
                        <span aria-hidden="true" className="min-[901px]:hidden">
                            +
                        </span>
                        {guest.count} <span className="max-[900px]:sr-only">{photosWord}</span>
                    </span>
                </p>
            </div>
        </Loop>
    );
}
