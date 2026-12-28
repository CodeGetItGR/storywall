import { strToU8, zipSync } from 'fflate';
import { http, HttpResponse } from 'msw';

import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import type { AdminDesignVersionDto, AdminDesignVersionsDto } from '@/lib/adminDesigns';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';

// The circus as an admin sees it: three versions, the second one live.

export function storyDesign(overrides: Partial<AdminInvitationThemeDto> = {}): AdminInvitationThemeDto {
    return storyTheme({
        id: 'design-1',
        name: 'Το τσίρκο',
        slug: 'to-tsirko',
        eventType: 'BAPTISM',
        kind: 'PACK',
        status: 'ACTIVE',
        liveVersion: 2,
        code: null,
        ...overrides,
    });
}

const version = (number: number, overrides: Partial<AdminDesignVersionDto> = {}): AdminDesignVersionDto => ({
    id: `version-${number}`,
    number,
    createdAt: `2026-06-1${number}T09:30:00Z`,
    publishedAt: null,
    live: false,
    fileBytes: 1_260_000 + number * 90_000,
    ...overrides,
});

export const storyVersions: AdminDesignVersionDto[] = [
    version(3),
    version(2, { live: true, publishedAt: '2026-06-12T10:00:00Z' }),
    version(1, { publishedAt: '2026-06-11T10:00:00Z' }),
];
export const storyDraft: AdminDesignVersionDto[] = [version(1)];

const DESIGN = '*/api/admin/invitation-themes/:id';

export function serveDesign(design: AdminInvitationThemeDto, { events, versions }: AdminDesignVersionsDto) {
    return [
        http.get(DESIGN, () => HttpResponse.json(design)),
        http.get(`${DESIGN}/versions`, () => HttpResponse.json({ events, versions })),
        http.get(`${DESIGN}/versions/:number`, ({ params }) =>
            HttpResponse.json({
                version: versions.find(({ number }) => number === Number(params.number)),
                pack: keptDesign.pack,
                report: { errors: [], warnings: [] },
                pictureUrls: keptDesign.urls,
            }),
        ),
        http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])),
        // The pictures its styles use as masks
        http.get('*/api/design-pictures/:slug/:pictureId', ({ params }) => fetch(keptDesign.urls[String(params.pictureId)])),
    ];
}

const zipFile = (name: string, files: Record<string, Uint8Array>) => new File([zipSync(files, { level: 0 })], name, { type: 'application/zip' });

async function fetched(path: string): Promise<[string, Uint8Array]> {
    const response = await fetch(`/design-proof/${path}`);
    return [path, new Uint8Array(await response.arrayBuffer())];
}

// The designer's own file, whole.
export async function circusZip(): Promise<File> {
    const paths = ['index.html', 'design.json', ...Object.values(keptDesign.files)];
    return zipFile('circus.zip', Object.fromEntries(await Promise.all(paths.map(fetched))));
}

// A page that reaches outside its file, in a font the library doesn't have.
export async function brokenZip(): Promise<File> {
    const [, json] = await fetched('design.json');
    const design = JSON.parse(new TextDecoder().decode(json)) as object;
    const page =
        '<!doctype html><html><head><style>.a { behavior: url(x) } .b { background: url(https://example.com/a.png) }</style></head>' +
        '<body><section data-section="godparents"><h2 data-text="heading"></h2><script>1</script></section></body></html>';
    return zipFile('circus-2.zip', {
        'index.html': strToU8(page),
        'design.json': strToU8(JSON.stringify({ ...design, fonts: { title: 'Balloon Greek', body: 'Playpen Sans' } })),
        'notes.txt': strToU8('notes'),
    });
}
