#!/usr/bin/env node
// Prints the GitHub Release tag for a release that went live today (Athens time):
// vYYYY.MM.DD, or .2 / .3 when that day already has a release in any of the repos.
// Read-only.
//
//   node release-tag.mjs                       storywall + guestwall-be, today in Athens
//   node release-tag.mjs --date 2026-11-22     a given live date
//   node release-tag.mjs --repo CodeGetItGR/storywall

import { execFileSync } from 'node:child_process';

const DEFAULT_REPOS = ['CodeGetItGR/storywall', 'CodeGetItGR/guestwall-be'];

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
    console.log('Usage: node release-tag.mjs [--date YYYY-MM-DD] [--repo owner/name]...\nDate defaults to today in Europe/Athens.');
    process.exit(0);
}
let date = null;
const repos = [];
for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--date') date = argv[++i];
    else if (argv[i] === '--repo') repos.push(argv[++i]);
    else throw new Error(`Unknown argument: ${argv[i]}`);
}

// en-CA formats as YYYY-MM-DD.
const athensToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const day = date ?? athensToday;
if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`Bad date: ${day}`);
const base = `v${day.replaceAll('-', '.')}`;

const taken = new Set();
for (const repo of repos.length ? repos : DEFAULT_REPOS) {
    const refs = execFileSync('gh', ['api', `repos/${repo}/git/matching-refs/tags/${base}`, '--jq', '.[].ref'], { encoding: 'utf8' });
    for (const ref of refs.split('\n').filter(Boolean)) taken.add(ref.replace('refs/tags/', ''));
}

let tag = base;
for (let n = 2; taken.has(tag); n++) tag = `${base}.${n}`;

console.log(tag);
if (taken.size) console.error(`Already used that day: ${[...taken].sort().join(', ')}`);
