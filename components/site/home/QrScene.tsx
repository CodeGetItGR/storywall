'use client';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { SceneArt } from '@/components/site/home/SceneArt';
import { ScenePhone } from '@/components/site/home/ScenePhone';
import { ScenePieces } from '@/components/site/home/ScenePieces';
import { SceneScreen } from '@/components/site/home/SceneScreen';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteScreen } from '@/components/site/shared/SitePhone';
import { HOME_ART } from '@/lib/site/home/art';
import { QR_BEHIND, QR_CODE_LIFT, QR_FRAME, QR_FRONT, QR_GALLERY, QR_LINE, QR_LINE_LIFT, QR_PHOTOS, QR_TAP } from '@/lib/site/home/qrScene';

type QrSceneProps = {
    copy: { codeAlt: string; galleryAlt: string; pageAlt: string };
    screens: { gallery: SiteScreen; page: SiteScreen };
};

// The code is scanned, its page opens, and the photos around fly into the gallery.
export function QrScene({ copy, screens }: QrSceneProps) {
    return (
        <SiteMotion className="relative aspect-[1065/1167] w-full">
            <ScenePieces pieces={QR_BEHIND} />
            {/* The page the code opens */}
            <ScenePhone alt={copy.pageAlt} at={[48.1, 14.2, 35.72]} screen={screens.page} />
            <span aria-hidden="true" className="pointer-events-none absolute top-[27.4%] left-[59.5%] block w-[5.258%]">
                <Loop
                    as="span"
                    className="block aspect-square rounded-full border-2 border-[rgba(255,111,97,.75)] bg-[rgba(255,125,98,.3)]"
                    move={QR_TAP}
                />
            </span>
            {/* The gallery: its photos move down as new ones land on top */}
            <ScenePhone alt={copy.galleryAlt} at={[15.34, 10.62, 40.69]} screen={screens.gallery}>
                <div className="absolute inset-x-0 top-[43.489%] bottom-0 overflow-hidden bg-white">
                    <Loop className="absolute inset-0" move={QR_GALLERY}>
                        <div className="absolute inset-0 overflow-hidden">
                            <SceneScreen className="-mt-[90.769%]" screen={screens.gallery} />
                        </div>
                        {QR_PHOTOS.map(({ art, column, land, row }) => (
                            <span
                                className="absolute block w-[41.8%] overflow-hidden rounded-[2.8cqw] bg-[#f1ebe6]"
                                key={art}
                                style={{ left: column === 0 ? '6.41%' : '51.54%', top: row === 1 ? '-37.61%' : '-76.09%' }}
                            >
                                <Loop as="span" className="block" move={land}>
                                    <SceneArt art={art} />
                                </Loop>
                            </span>
                        ))}
                    </Loop>
                </div>
            </ScenePhone>
            {/* The code, and the camera's frame and line while it is scanned */}
            <div className="absolute top-[49.015%] left-[.094%] w-[29.202%]">
                <Loop move={QR_CODE_LIFT}>
                    <ProtectedImage
                        alt={copy.codeAlt}
                        className="h-auto w-full max-w-none"
                        sizes="135px"
                        src="/site/home/qr-code.webp"
                        {...HOME_ART['qr-code']}
                    />
                </Loop>
            </div>
            <span aria-hidden="true" className="pointer-events-none absolute top-[51.071%] left-[2.629%] block w-[18.122%]">
                <Loop as="span" className="block" move={QR_LINE_LIFT}>
                    <span className="relative block aspect-square rotate-9 overflow-hidden rounded-[3%]">
                        <Loop
                            as="span"
                            className="absolute inset-x-0 top-0 block h-[30%] border-b-2 border-[#22c55e] bg-[linear-gradient(180deg,rgba(34,197,94,0),rgba(34,197,94,.34))]"
                            move={QR_LINE}
                        />
                    </span>
                </Loop>
            </span>
            <span aria-hidden="true" className="pointer-events-none absolute top-[47.344%] left-[-1.455%] block w-[26.291%]">
                <Loop as="span" className="block" move={QR_FRAME}>
                    <svg
                        className="block w-full rotate-9 overflow-visible drop-shadow-[0_0_5px_rgba(34,197,94,.75)]"
                        fill="none"
                        stroke="#22c55e"
                        strokeLinecap="round"
                        strokeWidth="4"
                        viewBox="0 0 100 100"
                    >
                        <path d="M4 26V14A10 10 0 0 1 14 4H26M74 4H86A10 10 0 0 1 96 14V26M96 74V86A10 10 0 0 1 86 96H74M26 96H14A10 10 0 0 1 4 86V74" />
                    </svg>
                </Loop>
            </span>
            <ScenePieces pieces={QR_FRONT} />
            {/* The photos on their way */}
            {QR_PHOTOS.map(({ art, column, fly }) => (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[43.8%] block w-[16.02%]"
                    key={art}
                    style={{ left: column === 0 ? '18.97%' : '36.27%' }}
                >
                    <Loop as="span" className="block rounded-[5%] bg-white p-[4%] shadow-[0_10px_22px_-8px_rgba(70,40,30,.5)]" move={fly}>
                        <SceneArt art={art} className="rounded-[4%]" />
                    </Loop>
                </span>
            ))}
        </SiteMotion>
    );
}
