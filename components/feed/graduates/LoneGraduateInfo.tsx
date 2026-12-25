import type { Graduate } from '@/lib/invitation/sections';

// A graduate alone on the top (KAN-306): the name, then the degree and university on one line, centred under the photo
// in the page's ink.
export function LoneGraduateInfo({ graduate }: { graduate: Graduate }) {
    const details = [graduate.degree, graduate.university].map((text) => text.trim()).filter(Boolean);

    return (
        <div data-text-path={`graduates.${graduate.id}.name`} className="on-page px-5 pt-4 text-center text-event-title">
            {/* Name */}
            {graduate.name.trim() && <p className="event-heading m-0 alegreya-light text-[2.5rem] leading-tight text-balance">{graduate.name}</p>}
            {/* Degree and university */}
            {details.length > 0 && (
                <p className="m-0 mt-1.5 font-sans text-[10.5px] leading-snug font-medium tracking-[0.14em] text-balance uppercase opacity-80">
                    {details.join(' · ')}
                </p>
            )}
        </div>
    );
}
