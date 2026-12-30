import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { SitePhone } from '@/components/site/shared/SitePhone';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { HeroAnswer } from '@/components/site/socialFeed/HeroAnswer';
import { HeroComment, HeroLikes } from '@/components/site/socialFeed/HeroBars';
import { HeroPost } from '@/components/site/socialFeed/HeroPost';
import { HeroSong } from '@/components/site/socialFeed/HeroSong';
import type { Locale } from '@/i18n/config';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

const PHONE_SIZES = '(min-width: 1081px) 260px, (min-width: 901px) 190px, 58vw';

type FloatingProps = { children: ReactNode; className: string; delay: number; seconds: number };

// A piece that floats up and down. Inside it, 1cqw is a hundredth of its width.
function Floating({ children, className, delay, seconds }: FloatingProps) {
    return (
        <div className={cn('absolute', className)}>
            <FeedLoop className="@container size-full" play={['float', seconds, delay]}>
                {children}
            </FeedLoop>
        </div>
    );
}

// Two phones with a wedding's feed, and what guests leave on it floating around them. Later pieces lie on earlier ones.
export function HeroArt() {
    const t = useTranslations('SiteSocialFeed.hero');
    const picture = useTranslations('SiteSocialFeed.pictures');
    const locale = useLocale() as Locale;
    const reaction = (name: 'fire' | 'glasses' | 'heart' | 'love' | 'note') => (
        <FeedImage alt={picture(name)} className="block h-auto w-full" name={name} sizes="100px" />
    );

    return (
        <FeedScene className="pointer-events-none relative top-auto left-auto mx-auto mt-6.5 mb-0 aspect-[868/1020] w-[calc(100%_-_16px)] max-w-115 min-[901px]:absolute min-[901px]:top-7.75 min-[901px]:left-124.75 min-[901px]:m-0 min-[901px]:aspect-[880/830] min-[901px]:w-146.5 min-[901px]:max-w-none min-[901px]:max-[1081px]:left-110 min-[901px]:max-[1081px]:origin-[0_50%] min-[901px]:max-[1081px]:scale-74">
            <Floating
                className="top-[17.25%] left-[66.07%] aspect-[723/322] w-[38.65%] min-[901px]:top-[23.97%] min-[901px]:left-[61.99%] min-[901px]:w-[38.12%]"
                delay={0}
                seconds={6.2}
            >
                <HeroComment />
            </Floating>
            {/* A post */}
            <div className="absolute top-[5.6%] left-[39.55%] aspect-[932/1727] w-[62.28%] min-[901px]:top-[5.14%] min-[901px]:left-[45%] min-[901px]:w-[49.3%]">
                <SitePhone
                    alt={t('postAlt')}
                    className="absolute top-[44.2%] left-[42.4%] aspect-[206/433] w-[78.5%] -translate-1/2"
                    screen={siteScreen('feed-post', locale)}
                    sizes={PHONE_SIZES}
                />
            </div>
            <Floating
                className="top-[8.72%] left-[.58%] w-[21.12%] min-[901px]:top-[13.85%] min-[901px]:left-[2.85%] min-[901px]:w-[20.83%]"
                delay={-0.9}
                seconds={7.1}
            >
                <FeedImage alt={t('coupleAlt')} className="block h-auto w-full" name="couple-sunglasses" sizes="122px" />
            </Floating>
            <Floating
                className="top-[27.34%] left-[1.1%] w-[15.45%] min-[901px]:top-[32.03%] min-[901px]:left-[3.13%] min-[901px]:w-[15.24%]"
                delay={-1.8}
                seconds={5.6}
            >
                {reaction('love')}
            </Floating>
            <Floating
                className="top-[44.73%] left-[2.94%] w-[12.72%] min-[901px]:top-[48.59%] min-[901px]:left-[4.04%] min-[901px]:w-[12.55%]"
                delay={-2.7}
                seconds={6.8}
            >
                {reaction('fire')}
            </Floating>
            <Floating
                className="top-[62.24%] left-[.52%] aspect-[797/644] w-[42.6%] min-[901px]:top-[54.57%] min-[901px]:left-[1.2%] min-[901px]:w-[42.02%]"
                delay={-3.6}
                seconds={7.6}
            >
                <HeroPost />
            </Floating>
            {/* The feed */}
            <div className="absolute top-[.7%] left-[7.52%] aspect-[1023/1908] w-[68.36%] min-[901px]:top-[.93%] min-[901px]:left-[12.63%] min-[901px]:w-[52.89%]">
                <SitePhone
                    alt={t('feedAlt')}
                    className="absolute top-[44.8%] left-[43.1%] aspect-[206/433] w-[80.2%] -translate-1/2"
                    priority
                    screen={siteScreen('feed-top', locale)}
                    sizes={PHONE_SIZES}
                />
            </div>
            <Floating
                className="top-[30.83%] left-[89.11%] w-[16.79%] min-[901px]:top-[32.47%] min-[901px]:left-[84.94%] min-[901px]:w-[16.56%]"
                delay={-4.5}
                seconds={6.4}
            >
                {reaction('note')}
            </Floating>
            <Floating
                className="top-[44.64%] left-[76.91%] aspect-[552/446] w-[29.51%] min-[901px]:top-[46.07%] min-[901px]:left-[76.31%] min-[901px]:w-[29.11%]"
                delay={-5.4}
                seconds={5.9}
            >
                <HeroSong />
            </Floating>
            <Floating
                className="top-[56.96%] left-[63.85%] aspect-[791/366] w-[42.28%] min-[901px]:top-[59.4%] min-[901px]:left-[58.67%] min-[901px]:w-[41.71%]"
                delay={-6.3}
                seconds={7.3}
            >
                <HeroLikes />
            </Floating>
            <Floating
                className="top-[70.13%] left-[91.88%] w-[13.15%] min-[901px]:top-[76.07%] min-[901px]:left-[87.11%] min-[901px]:w-[12.97%]"
                delay={-7.2}
                seconds={6.6}
            >
                {reaction('heart')}
            </Floating>
            <Floating
                className="top-[89.7%] left-[61.99%] aspect-[511/305] w-[27.32%] min-[901px]:top-[87.1%] min-[901px]:left-[58.76%] min-[901px]:w-[26.94%]"
                delay={-8.1}
                seconds={7}
            >
                <HeroAnswer />
            </Floating>
            <Floating
                className="top-[79.86%] left-[79.9%] w-[16.41%] min-[901px]:top-[80.06%] min-[901px]:left-[74.38%] min-[901px]:w-[16.19%]"
                delay={-9}
                seconds={6}
            >
                {reaction('glasses')}
            </Floating>
        </FeedScene>
    );
}
