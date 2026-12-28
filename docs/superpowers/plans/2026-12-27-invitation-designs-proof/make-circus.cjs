// Writes the designer's files of the circus from his page: node make-circus.cjs <folder>
// One file per section in circus/. A new one is added to SECTIONS, in his page's order.
const fs = require('fs');
const prettier = require('prettier');

const SECTIONS = ['cover', 'poem', 'countdown', 'family', 'schedule', 'places', 'game', 'photos', 'wishes', 'gift', 'rsvp'];

const [, , out] = process.argv;
const opening = require('./circus/opening.cjs');
const sections = SECTIONS.map((name) => require(`./circus/${name}.cjs`));
const parts = [require('./circus/shared.cjs'), require('./circus/figures.cjs'), ...sections];
const all = (field) => Object.assign({}, ...[...parts, opening].map((part) => part[field]));
const byName = (pictures) =>
    Object.keys(pictures)
        .sort()
        .map((name) => [`img/${name}.webp`, pictures[name]]);

const html = `<!doctype html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>Το τσίρκο</title>
<style>
${parts.map(({ css }) => css).join('\n\n')}
</style>
</head>
<body>

${sections.map((section) => section.html).join('\n\n')}

</body>
</html>
`;

const json = {
    format: 1,
    name: 'Το τσίρκο',
    eventTypes: ['BAPTISM'],
    fonts: { title: 'Playpen Sans', body: 'Playpen Sans' },
    colors: { text: '#4a2a22', primary: '#c43a2c', secondary: '#ffd257', buttonBg: '#c43a2c', buttonText: '#ffffff', page: '#bfe4f1' },
    opening: opening.opening,
    texts: all('texts'),
    labels: all('labels'),
    pictures: Object.fromEntries(byName(all('pictures'))),
};

(async () => {
    const path = `${out}/design.json`;
    const style = await prettier.resolveConfig(__filename);
    fs.writeFileSync(`${out}/index.html`, html);
    fs.writeFileSync(path, await prettier.format(JSON.stringify(json), { ...style, parser: 'json' }));
})();
