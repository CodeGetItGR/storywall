#!/usr/bin/env node
// Compares the CSS that production and staging serve for the same page, rule by rule.
// After a release the two run the same code, so any difference means a stale Vercel build
// (2026-11-22: production missed the new --mint token until a redeploy without build cache).
// Read-only: plain GET requests.
//
//   node compare-css.mjs                 compares /el
//   node compare-css.mjs --path /en

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
    console.log('Usage: node compare-css.mjs [--path /el] [--prod https://www.storywall.gr] [--staging https://staging.storywall.gr]');
    process.exit(0);
}
const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : fallback;
};
const path = opt('--path', '/el');
const sites = { production: opt('--prod', 'https://www.storywall.gr'), staging: opt('--staging', 'https://staging.storywall.gr') };

async function rules(origin) {
    const res = await fetch(origin + path, { redirect: 'follow', headers: { 'user-agent': 'release-css-check' } });
    if (!res.ok) throw new Error(`${origin}${path} answered ${res.status}`);
    const html = await res.text();
    const hrefs = [...new Set([...html.matchAll(/href="([^"]+\.css[^"]*)"/g)].map((m) => m[1]))];
    if (hrefs.length === 0) throw new Error(`No stylesheets found on ${origin}${path}`);
    const set = new Set();
    for (const href of hrefs) {
        const css = await (await fetch(new URL(href, res.url))).text();
        for (const rule of css.split('}')) {
            const r = rule.replace(/\s+/g, ' ').trim();
            if (r) set.add(r);
        }
    }
    return { hrefs, set };
}

const [prod, stag] = await Promise.all([rules(sites.production), rules(sites.staging)]);
const onlyProd = [...prod.set].filter((r) => !stag.set.has(r));
const onlyStaging = [...stag.set].filter((r) => !prod.set.has(r));

console.log(`Page ${path}: production ${prod.hrefs.length} stylesheet(s), ${prod.set.size} rules; staging ${stag.hrefs.length}, ${stag.set.size} rules.`);
if (onlyProd.length === 0 && onlyStaging.length === 0) {
    console.log('Same CSS on both.');
    process.exit(0);
}
const show = (label, list) => {
    console.log(`\n${label} (${list.length}):`);
    for (const r of list.slice(0, 15)) console.log(`  ${r.slice(0, 160)}`);
    if (list.length > 15) console.log(`  … ${list.length - 15} more`);
};
show('Only on staging', onlyStaging);
show('Only on production', onlyProd);
console.log('\nIf main and staging hold the same code, redeploy production in Vercel with "Use existing Build Cache" unticked, then run this again.');
process.exit(1);
