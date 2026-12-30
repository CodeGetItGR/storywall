import { describe, expect, it } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import { premiumTiles } from '@/lib/feedModuleTiles';
import { EVERY_SECTION_SINCE, everySection, type StarterEvent } from '@/lib/feedStarterSections';
import { withIncludedModules } from '@/lib/includedModules';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { setupConfig } from '@/lib/invitationSetup/config';
import { isExtraAvailable } from '@/lib/invitationSetup/extras';

// An event that has the invitation and only what it brings.
const modules = storyModules(withIncludedModules(['save_my_date']) as never);
const empty = { ...defaultFeedLayout(), sections: [] };

const TYPES = ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GENDER_REVEAL', 'GRADUATION'];

describe.each(TYPES)('the invitation of a %s offers Schedule and RSVP', (eventType) => {
    it('in the setup guide', () => {
        const offered = setupConfig(eventType)!.extras.filter((id) => isExtraAvailable(empty, id, { eventType, modules }));
        expect(offered).toEqual(expect.arrayContaining(['rsvp', 'program']));
    });

    it('under the + button', () => {
        const tiles = premiumTiles({ document: empty, modules, offers: [], canAdd: true });
        expect(tiles).toEqual(
            expect.arrayContaining([
                { module: 'rsvp', action: 'add' },
                { module: 'schedule', action: 'add' },
            ]),
        );
    });

    it('in the ready sections', () => {
        const event = { eventType, modules, createdAt: EVERY_SECTION_SINCE } as StarterEvent;
        const kinds = everySection(event, sectionCopy('el')).map((section) => moduleOfBlock(section) ?? section.type);
        expect(kinds).toEqual(expect.arrayContaining(['schedule', 'feedRsvp']));
    });
});
