// Writes the invitation format as JSON Schema, for the backend to check what
// it stores against the same rules. Run after changing lib/invitation and
// copy the files into guestwall-be's src/main/resources/invitation/. With a
// second folder, it also writes the sample theme and invitation there, for
// guestwall-be's tests (src/test/resources/invitation/).
//
//   JITI_TSCONFIG_PATHS=true npx jiti scripts/save-my-date/export-json-schema.ts <output folder> [samples folder]
//
// JSON Schema cannot express the cross-field rules (unique ids, the footer
// last, text style paths); the backend checks those in code, and for an uploaded
// design lib/designs/__fixtures__/packCases.json holds both sides to one answer.
//
// The backend's invitation-document also takes blocks the app no longer writes
// and saved layouts still hold (feedDescription, the vendors and the playlist):
// carry a change over, never the whole file.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

import keptDesign from '@/components/designs/proof/keptDesign.json';
import { designTheme } from '@/lib/designs/designTheme';
import { BUILT_IN_FONTS } from '@/lib/designs/fonts';
import { designPackSchema } from '@/lib/designs/format';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import { themeDesignSchema } from '@/lib/invitation/theme';

const [outDir, samplesDir] = process.argv.slice(2);
if (!outDir) {
    console.error('Usage: export-json-schema.ts <output folder> [samples folder]');
    process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const schemas = { 'invitation-document': invitationDocumentSchema, 'theme-design': themeDesignSchema, 'design-pack': designPackSchema };
for (const [name, schema] of Object.entries(schemas)) {
    const json = z.toJSONSchema(schema, { target: 'draft-2020-12', reused: 'ref', unrepresentable: 'throw' });
    writeFileSync(join(outDir, `${name}.schema.json`), `${JSON.stringify(json, null, 2)}\n`);
}

writeFileSync(join(outDir, 'design-fonts.json'), `${JSON.stringify(BUILT_IN_FONTS, null, 2)}\n`);

// The row of an uploaded design holds what a painted theme's does. The backend puts each design's own colours, fonts and id in it.
const noColor = '#333333';
const colors = { text: noColor, primary: noColor, secondary: '#cccccc', buttonBg: noColor, buttonText: '#ffffff', page: '#ffffff' };
const designRow = {
    design: designTheme({ colors, fonts: { title: 'serif', body: 'sans-serif' } }),
    document: { schemaVersion: 1, themeId: 'design', overrides: {}, sections: [] } satisfies InvitationDocument,
};
writeFileSync(join(outDir, 'design-row.json'), `${JSON.stringify(designRow, null, 2)}\n`);

if (samplesDir) {
    mkdirSync(samplesDir, { recursive: true });
    writeFileSync(join(samplesDir, 'circus-pack.json'), `${JSON.stringify(designPackSchema.parse(keptDesign.pack))}\n`);
    writeFileSync(join(samplesDir, 'sample-design.json'), `${JSON.stringify(SAMPLE_THEME, null, 2)}\n`);
    writeFileSync(join(samplesDir, 'sample-document.json'), `${JSON.stringify(SAMPLE_DOCUMENT, null, 2)}\n`);
}
