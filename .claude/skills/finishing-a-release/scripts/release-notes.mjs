#!/usr/bin/env node
// Builds a GitHub Release body from a merged release PR: its "What's new / Τι αλλάζει",
// "Release notes" and (backend) "Migrations" sections copied as they are, then "Release PR: <url>".
// Also lists the Jira keys in those notes and which of them still have open PRs (those stay In Review).
// Read-only.
//
//   node release-notes.mjs --pr 393 --out notes.md
//   node release-notes.mjs --repo CodeGetItGR/guestwall-be --pr 169 --out be-notes.md

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h') || !argv.includes('--pr')) {
    console.log('Usage: node release-notes.mjs --pr <number> [--repo owner/name] [--out file]\nDefault repo CodeGetItGR/storywall. Without --out the notes go to stdout.');
    process.exit(argv.includes('--pr') ? 0 : 1);
}
const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : fallback;
};
const repo = opt('--repo', 'CodeGetItGR/storywall');
const pr = opt('--pr');
const out = opt('--out', null);
const SECTIONS = ["What's new / Τι αλλάζει", 'Release notes', 'Migrations'];
const OTHER_REPOS = ['CodeGetItGR/storywall', 'CodeGetItGR/guestwall-be'];

const gh = (args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const { body, url, state, baseRefName } = JSON.parse(gh(['pr', 'view', pr, '-R', repo, '--json', 'body,url,state,baseRefName']));
if (baseRefName !== 'main') console.error(`WARNING: #${pr} targets ${baseRefName}, not main. Is this the release PR?`);
if (state !== 'MERGED') console.error(`WARNING: #${pr} is ${state}, not merged yet.`);

// Split the body on level-2 headings, keeping each heading with its text.
const parts = {};
let current = null;
for (const line of body.replace(/\r\n/g, '\n').split('\n')) {
    const h = line.match(/^## (.+?)\s*$/);
    if (h) current = h[1];
    if (current) (parts[current] ??= []).push(line);
}
const picked = SECTIONS.filter((s) => parts[s]).map((s) => parts[s].join('\n').trimEnd());
for (const s of SECTIONS.slice(0, 2)) if (!parts[s]) console.error(`WARNING: no "## ${s}" section in #${pr}.`);

const notes = `${picked.join('\n\n')}\n\nRelease PR: ${url}\n`;
if (out) writeFileSync(out, notes);
else process.stdout.write(notes);

// Jira keys named in the Release notes section, and the open PRs that still carry any of them.
const releaseNotes = (parts['Release notes'] ?? []).join('\n');
const keys = [...new Set([...releaseNotes.matchAll(/\bKAN-(\d+)\b/gi)].map((m) => `KAN-${m[1]}`))].sort(
    (a, b) => Number(a.slice(4)) - Number(b.slice(4)),
);
console.error(`\nKeys in Release notes (${keys.length}): ${keys.join(', ') || 'none'}`);
const held = [];
for (const r of OTHER_REPOS) {
    const open = JSON.parse(gh(['pr', 'list', '-R', r, '--state', 'open', '--limit', '200', '--json', 'number,title,headRefName']));
    for (const o of open) {
        const text = `${o.title} ${o.headRefName}`;
        for (const k of keys) if (new RegExp(`\\b${k}\\b`, 'i').test(text)) held.push(`${k}: ${r.split('/')[1]}#${o.number}`);
    }
}
console.error(held.length ? `Still on open PRs (stay In Review):\n  ${held.join('\n  ')}` : 'No open PR carries these keys.');
