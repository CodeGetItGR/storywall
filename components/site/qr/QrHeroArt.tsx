import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { QrHeroAlbum } from '@/components/site/qr/QrHeroAlbum';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SitePhone } from '@/components/site/shared/SitePhone';
import type { Locale } from '@/i18n/config';
import {
    HERO_BOTTOM_POST,
    HERO_CODE_FRAME,
    HERO_CODE_LIFT,
    HERO_CODE_SCAN,
    HERO_FATHER,
    HERO_FIRE,
    HERO_HEART,
    HERO_HEART_SMALL,
    HERO_PRINT_LEFT,
    HERO_PRINT_RIGHT,
    HERO_PRINT_TOP,
    HERO_TAP,
    HERO_TOP_POST,
} from '@/lib/site/motion/qr';
import type { SiteMove } from '@/lib/site/motion/types';
import { qrPicture } from '@/lib/site/qr';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

const PHONE_SIZES = '(max-width: 900px) 190px, 230px';
const POST_SIZES = '(max-width: 900px) 170px, 215px';

// The hero's picture: the code on its card, the page it opens, and the album that fills up. Places are the board's,
// in percent of the whole picture.
export async function QrHeroArt({ className, locale }: { className?: string; locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.hero.pictures' });

    return (
        <SiteMotion className={cn('pointer-events-none aspect-[1065/1167]', className)}>
            {/* Prints behind */}
            <Decoration className="top-[22.965%] left-[1.784%] aspect-[521/683] w-[24.46%]" move={HERO_PRINT_LEFT} name="print-aisle" />
            <Decoration className="top-[1.285%] left-[51.268%] aspect-[333/338] w-[15.634%]" move={HERO_PRINT_TOP} name="print-blurred-dance" />
            <Loop className="absolute top-[-.6%] left-[63.474%] w-[34.507%] origin-[42%_43%]" move={HERO_TOP_POST}>
                <ProtectedImage
                    alt={t('laughing')}
                    className="h-auto w-full"
                    height={703}
                    sizes={POST_SIZES}
                    src={qrPicture('post-laughing')}
                    width={735}
                />
            </Loop>
            <Decoration className="top-[26.307%] left-[83.005%] aspect-[413/352] w-[19.39%]" move={HERO_PRINT_RIGHT} name="print-blurred-group" />
            <Loop className="absolute top-[71.894%] left-[44.413%] w-[37.418%] origin-[42%_43%]" move={HERO_BOTTOM_POST}>
                <ProtectedImage
                    alt={t('cheering')}
                    className="h-auto w-full"
                    height={644}
                    sizes={POST_SIZES}
                    src={qrPicture('post-cheering')}
                    width={797}
                />
            </Loop>
            {/* The page the code opens */}
            <div className="absolute top-[14.15%] left-[48.32%] w-[35.2%]">
                <SitePhone priority alt={t('choices')} className="w-full" screen={siteScreen('qr-choices', locale)} sizes={PHONE_SIZES} />
            </div>
            <Loop
                aria-hidden="true"
                className="absolute top-[27.17%] left-[64.507%] aspect-square w-[5.258%] rounded-full border-2 border-[rgba(255,111,97,.75)] bg-[rgba(255,125,98,.3)]"
                move={HERO_TAP}
            />
            {/* The album */}
            <div className="absolute top-[10.6%] left-[15.68%] w-[39.3%]">
                <SitePhone priority alt={t('album')} className="w-full" screen={siteScreen('gallery', locale)} sizes={PHONE_SIZES} />
                <QrHeroAlbum alt={t('album')} locale={locale} sizes={PHONE_SIZES} />
            </div>
            {/* The code's card, scanned */}
            <Loop className="absolute top-[49.015%] left-[.094%] w-[29.202%]" move={HERO_CODE_LIFT}>
                <ProtectedImage
                    priority
                    alt={t('qr')}
                    className="h-auto w-full"
                    height={615}
                    sizes="(max-width: 900px) 140px, 170px"
                    src={qrPicture('qr-card')}
                    width={622}
                />
                <div aria-hidden="true" className="absolute top-[7.8%] left-[8.68%] aspect-square w-[62.06%] rotate-9 overflow-hidden rounded-[3%]">
                    <Loop
                        className="absolute inset-x-0 top-0 h-[30%] border-b-2 border-[#22c55e] bg-[linear-gradient(180deg,rgba(34,197,94,0),rgba(34,197,94,.34))]"
                        move={HERO_CODE_SCAN}
                    />
                </div>
                <Loop aria-hidden="true" className="absolute top-[-6.34%] left-[-5.3%] aspect-square w-[90.03%]" move={HERO_CODE_FRAME}>
                    <svg
                        className="block size-full rotate-9 overflow-visible drop-shadow-[0_0_5px_rgba(34,197,94,.75)]"
                        fill="none"
                        stroke="#22c55e"
                        strokeLinecap="round"
                        strokeWidth="4"
                        viewBox="0 0 100 100"
                    >
                        <path d="M4 26V14A10 10 0 0 1 14 4H26M74 4H86A10 10 0 0 1 96 14V26M96 74V86A10 10 0 0 1 86 96H74M26 96H14A10 10 0 0 1 4 86V74" />
                    </svg>
                </Loop>
            </Loop>
            {/* The bride and her father */}
            <Loop className="absolute top-[47.558%] left-[79.531%] w-[20.469%] origin-[35%_40%]" move={HERO_FATHER}>
                <ProtectedImage
                    alt={t('father')}
                    className="h-auto w-full"
                    height={462}
                    sizes="(max-width: 900px) 100px, 120px"
                    src={qrPicture('print-father')}
                    width={436}
                />
            </Loop>
            {/* Fire and hearts */}
            <Decoration className="top-[40.874%] left-[84.507%] aspect-[217/211] w-[10.188%] origin-[20%_25%]" move={HERO_FIRE} name="fire" />
            <Decoration
                className="top-[1.285%] left-[62.066%] aspect-[147/165] w-[6.901%] origin-[25%_22%]"
                move={HERO_HEART_SMALL}
                name="heart-small"
            />
            <Decoration className="top-[91.688%] left-[44.977%] aspect-[188/209] w-[8.826%] origin-[30%_29%]" move={HERO_HEART} name="heart" />
        </SiteMotion>
    );
}

function Decoration({ className, move, name }: { className: string; move: SiteMove; name: string }) {
    const picture: CSSProperties = { backgroundImage: `url(${qrPicture(name)})` };
    return <Loop aria-hidden="true" className={cn('absolute bg-[length:100%_100%]', className)} move={move} style={picture} />;
}
