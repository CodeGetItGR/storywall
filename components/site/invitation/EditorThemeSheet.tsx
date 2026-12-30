import { ProtectedImage } from '@/components/common/ProtectedImage';
import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import type { Locale } from '@/i18n/config';
import { type InvitationTop, invitationTop } from '@/lib/site/invitationTops';
import { EDITOR } from '@/lib/site/motion/invitation';

const DESIGNS: InvitationTop[] = ['baptism', 'wedding-dark', 'wedding-dark', 'wedding'];
const TAP = 'absolute top-1/2 left-1/2 -mt-[7cqw] -ml-[7cqw] size-[14cqw] rounded-full border-[.8cqw] border-white bg-white/50 shadow-md';

// The panel the designs are picked from, over the invitation. Part of a picture: nothing here can be pressed.
export function EditorThemeSheet({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <div aria-hidden="true" className="absolute inset-x-0 top-[34cqw] bottom-0 bg-[#26252b] p-[4cqw]">
            <p className="ml-auto w-max rounded-[2.4cqw] bg-[#f5795f] px-[5cqw] py-[2.6cqw] text-[4.6cqw] leading-none font-semibold text-white">
                {t('features.editor.done')}
            </p>
            <div className="mt-[9cqw] grid grid-cols-2 gap-[4cqw]">
                {DESIGNS.map((name, index) => (
                    <div
                        className="relative aspect-[3/4] rounded-[4cqw] border-[1.4cqw] border-white bg-white"
                        key={index}
                    >
                        <ProtectedImage
                            fill
                            alt={t(name === 'baptism' ? 'hero.baptismAlt' : 'hero.weddingAlt')}
                            className="rounded-[2.6cqw] object-cover object-top"
                            sizes="(min-width: 901px) 100px, 16vw"
                            src={invitationTop(name, locale).src}
                        />
                        {/* The chosen design, and the finger */}
                        {index === 1 && (
                            <>
                                <Loop
                                    className="absolute -inset-[1.4cqw] rounded-[4.6cqw] border-[1.2cqw] border-[#fb8a68]"
                                    move={EDITOR.otherDesign}
                                />
                                <Loop className={TAP} move={EDITOR.tapDesign} />
                            </>
                        )}
                        {index === 3 && <Loop className={TAP} move={EDITOR.tapBack} />}
                    </div>
                ))}
            </div>
        </div>
    );
}
