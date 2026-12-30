import { type ReactNode, useCallback, useMemo, useState } from 'react';

import { storyWizardPlans } from '@/.storybook/fixtures';
import { STORY_THEME } from '@/.storybook/invitation';
import { stagingSlot, WEDDING_001_THEME } from '@/.storybook/stagingThemes';
import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { invitationThemeChoice, readThemeChoice } from '@/lib/feedThemes';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { ThemeDesign } from '@/lib/invitation/theme';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { CreateEventFormContext, type CreateEventFormValue } from '@/providers/createEvent/CreateEventFormContext';

// The wizard's Save my date theme stories (KAN-345): two of staging's wedding themes (Γάμος 001, cream florals, and
// Γάμος 002, pale lavender), painted art only, and a stand-in for the wizard's form.
const THEMES = '/storybook-assets/themes';

export const WIZARD_THEME_SLUGS = { first: 'gamos-001', second: 'gamos-002' } as const;

const THEME_002: ThemeDesign = {
    ...STORY_THEME,
    colors: { text: '#4a4560', primary: '#7d6fa8', buttonBg: '#6b5c9a', secondary: '#ece8f5', buttonText: '#ffffff' },
    backgrounds: { ...STORY_THEME.backgrounds, content: stagingSlot('wedding-002-content') },
};

const MEDIA_IDS = [
    'wedding-001-top-mobile',
    'wedding-001-top-desktop',
    'wedding-001-content-mobile',
    'wedding-001-content-desktop',
    'wedding-001-ceremony-icon',
    'wedding-001-reception-icon',
    'wedding-002-content-mobile',
    'wedding-002-content-desktop',
];

const ASSET_URLS = Object.fromEntries(MEDIA_IDS.map((id) => [id, `${THEMES}/${id}.webp`]));

// The theme as GET /api/invitation-themes/{slug} sends it.
export function wizardThemeDto(slug: string, name: string, design: ThemeDesign): InvitationThemePublicDto {
    return {
        slug,
        name,
        eventType: 'WEDDING',
        design,
        document: {
            schemaVersion: INVITATION_SCHEMA_VERSION,
            themeId: slug,
            overrides: {},
            sections: [
                { ...SAMPLE_SECTIONS.top, style: { ...SAMPLE_SECTIONS.top.style, effect: undefined } },
                SAMPLE_SECTIONS.invitation,
                SAMPLE_SECTIONS.coupleNames,
                SAMPLE_SECTIONS.date,
                SAMPLE_SECTIONS.footer,
            ],
        },
        assetUrls: ASSET_URLS,
    };
}

export const WIZARD_THEME_001 = wizardThemeDto(WIZARD_THEME_SLUGS.first, 'Γάμος 001', WEDDING_001_THEME);
export const WIZARD_THEME_002 = wizardThemeDto(WIZARD_THEME_SLUGS.second, 'Γάμος 002', THEME_002);

const CARDS = [
    { slug: WIZARD_THEME_SLUGS.first, name: 'Γάμος 001', cardColor: '#efe7ec', illustrationUrl: `${THEMES}/wedding-001-top-mobile.webp`, titleColor: '#b89c75' },
    { slug: WIZARD_THEME_SLUGS.second, name: 'Γάμος 002', cardColor: '#ece8f5', illustrationUrl: `${THEMES}/wedding-002-content-mobile.webp`, titleColor: '#7d6fa8' },
];

// The wizard offers this step only to a plan with Save my date (usesSaveMyDateThemes), and the preview's starting
// sections come from that module (starterSectionTypes): without it the preview draws the cover alone.
const STORY_PLAN = storyWizardPlans.find((plan) => plan.code === 'STORY');
const WEDDING_PLAN = STORY_PLAN && { ...STORY_PLAN, moduleKeys: [...STORY_PLAN.moduleKeys, SAVE_MY_DATE_MODULE_KEY] };

type StubProps = { children: ReactNode; uses?: boolean; isLoading?: boolean; error?: string | null };

// The wizard's form as far as the Theme step and its preview read it: a Save my date wedding plan with the details typed.
export function WizardThemeFormStub({ children, uses = true, isLoading = false, error = null }: StubProps) {
    const [picked, setPicked] = useState<string>(WIZARD_THEME_SLUGS.first);
    const select = useCallback((choice: string | null) => {
        const slug = readThemeChoice(choice);
        if (slug) setPicked(slug);
    }, []);
    const nameOf = useCallback((slug: string) => CARDS.find((card) => card.slug === slug)?.name ?? slug, []);

    const value = useMemo(() => {
        const options: ThemeRadioOption[] = CARDS.map((card) => ({
            id: invitationThemeChoice(card.slug),
            presetId: invitationThemeChoice(card.slug),
            label: card.name,
            backgroundColor: card.cardColor,
            illustrationUrl: card.illustrationUrl,
            titleColor: card.titleColor,
            headingFont: null,
            titleFontFamily: null,
            neutralSwatch: true,
            selected: card.slug === picked,
        }));
        return {
            title: 'Μαρία & Γιάννης',
            startAt: '2026-09-12T18:00',
            timezone: 'Europe/Athens',
            locationName: 'Άγιος Δημήτριος',
            locationAddress: 'Κηφισίας 123, Αθήνα',
            asksDate: true,
            asksVenue: true,
            selectedEventType: 'WEDDING',
            selectedPlan: WEDDING_PLAN,
            error,
            themePresets: [
                {
                    id: 'swan',
                    key: 'swan',
                    name: { en: 'Swan', el: 'Κύκνος' },
                    backgroundColor: '#FFF0F1',
                    illustrationUrl: `${THEMES}/wedding-001-top-mobile.webp`,
                    titleColor: null,
                    headingFont: null,
                },
                {
                    id: 'stars',
                    key: 'stars',
                    name: { en: 'Stars', el: 'Αστέρια' },
                    backgroundColor: '#EEF3FF',
                    illustrationUrl: `${THEMES}/wedding-002-content-mobile.webp`,
                    titleColor: null,
                    headingFont: null,
                },
            ],
            isThemePresetsLoading: false,
            themePresetsError: null,
            selectedThemePresetId: 'swan',
            onSelectThemePreset: () => undefined,
            saveMyDateThemes: { uses, available: uses, isLoading, options, pickedSlug: picked, select, nameOf, fontFaces: '' },
        } as unknown as CreateEventFormValue;
    }, [uses, isLoading, error, picked, select, nameOf]);

    return <CreateEventFormContext.Provider value={value}>{children}</CreateEventFormContext.Provider>;
}
