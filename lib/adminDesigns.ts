import { type AdminInvitationThemeDto, slugifyThemeName, uniqueThemeSlug } from '@/lib/adminInvitationThemes';
import type { CheckedDesign } from '@/lib/designs/compile/checkDesignFile';
import type { DesignProblem } from '@/lib/designs/compile/problems';

// Invitation designs in the admin: guestwall-be's InvitationDesignAdminController (KAN-365) and the logic around it.
// A design is a theme row of kind PACK. Its name, status and listing are saved like any theme's.

// InvitationDesignVersionDto. Without a publishedAt nobody has seen it.
export type AdminDesignVersionDto = {
    id: string;
    number: number;
    createdAt: string;
    publishedAt: string | null;
    live: boolean;
    fileBytes: number;
};

// InvitationDesignVersionsDto: newest first. `events` counts the events on the design.
export type AdminDesignVersionsDto = { events: number; versions: AdminDesignVersionDto[] };

// InvitationDesignVersionDetailDto. The addresses may be presigned and expire.
export type AdminDesignVersionDetailDto = {
    version: AdminDesignVersionDto;
    pack: unknown;
    report: DesignReportDto;
    pictureUrls: Record<string, string>;
};

export type DesignReportDto = { errors: DesignProblem[]; warnings: DesignProblem[] };

export type AdminDesignCreateDto = { name: string; slug: string; eventTypes: [string]; cardColor?: string };
export type AdminDesignVersionCreateDto = { pack: unknown; report: DesignReportDto; fileBytes: number; cardPictureId?: string };

export type DesignVersionState = 'DRAFT' | 'LIVE' | 'EARLIER';

export function designVersionState({ live, publishedAt }: Pick<AdminDesignVersionDto, 'live' | 'publishedAt'>): DesignVersionState {
    if (live) return 'LIVE';
    return publishedAt ? 'EARLIER' : 'DRAFT';
}

// The first version to go out also puts the design in the hosts' list, unless an admin has hidden it.
export const isFirstPublish = ({ status, liveVersion }: Pick<AdminInvitationThemeDto, 'status' | 'liveVersion'>) =>
    status === 'DRAFT' && typeof liveVersion !== 'number';

// The row a first upload makes, named after the file. Its slug is one no theme has.
export function designCreateRequest({ design: { details } }: CheckedDesign, takenSlugs: Iterable<string>): AdminDesignCreateDto {
    const { name, eventType, card } = details!;
    return {
        name,
        slug: uniqueThemeSlug(slugifyThemeName(name), takenSlugs),
        eventTypes: [eventType!],
        ...(card && { cardColor: card.color }),
    };
}

// Only a file with nothing wrong in it is saved, so the report that goes with it is empty.
export function designVersionRequest({ design: { pack, details }, fileBytes }: CheckedDesign): AdminDesignVersionCreateDto {
    return {
        pack,
        report: { errors: [], warnings: [] },
        fileBytes,
        ...(details?.card && { cardPictureId: details.card.picture }),
    };
}

// The report as text, for whoever mends the file.
export function designReportText(problems: readonly DesignProblem[], fontLines: readonly string[]): string {
    return [...problems.map(({ code, section, detail }) => [code, section, detail].filter(Boolean).join(' · ')), ...fontLines].join('\n');
}

export function formatFileSize(locale: string, bytes: number): string {
    return new Intl.NumberFormat(locale, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(
        bytes / 1024 / 1024,
    );
}
