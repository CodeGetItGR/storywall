#!/usr/bin/env node
// Gets a fresh storywall worktree ready: right base, right node_modules, .env.local.
// Run it from inside the worktree. Without flags it only reports and links node_modules
// when an exact match exists; anything riskier needs a flag.
//
//   node setup-worktree.mjs                       report + link a matching node_modules + copy .env.local
//   node setup-worktree.mjs --reset-to-staging    also move a clean branch with no commits of its own to origin/staging
//   node setup-worktree.mjs --name kan-12-short-slug   also rename the branch to claude/kan-12-short-slug
//   node setup-worktree.mjs --link <dir>          link that checkout's node_modules even if versions differ

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, readFileSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 10).join('\n').replace(/^\/\/ ?/gm, ''));
    process.exit(0);
}
const opt = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : null;
};
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const here = resolve(git('rev-parse', '--show-toplevel'));
const worktrees = git('worktree', 'list', '--porcelain')
    .split('\n')
    .filter((l) => l.startsWith('worktree '))
    .map((l) => resolve(l.slice(9)));
const main = worktrees[0];
if (here === main) {
    console.error('This is the main checkout, not a worktree. Other sessions switch its branch; work in a worktree instead.');
    process.exit(1);
}
const report = [];

// 1. Base branch. App worktrees used to start from main, which lags staging.
git('fetch', 'origin', 'staging', 'main', '--quiet');
const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
const own = Number(git('rev-list', '--count', 'origin/staging..HEAD'));
const behind = Number(git('rev-list', '--count', 'HEAD..origin/staging'));
const dirty = git('status', '--porcelain') !== '';
if (behind === 0) report.push(`Base: ${branch} has everything on origin/staging (${own} commit(s) of its own).`);
else if (own === 0 && !dirty) {
    if (argv.includes('--reset-to-staging')) {
        git('reset', '--hard', 'origin/staging');
        report.push(`Base: moved ${branch} to origin/staging (it had no commits of its own).`);
    } else report.push(`Base: ${branch} is ${behind} commit(s) behind origin/staging with nothing of its own. Rerun with --reset-to-staging.`);
} else report.push(`Base: ${branch} is ${behind} behind origin/staging and has ${own} commit(s)${dirty ? ' and uncommitted changes' : ''}. Ask before merging or resetting.`);

// 2. Branch name.
const name = opt('--name');
if (name) {
    git('branch', '-m', `claude/${name}`);
    report.push(`Branch: renamed to claude/${name}.`);
}

// 3. node_modules: link to a checkout whose INSTALLED versions match this lockfile.
// Lockfiles can match while node_modules lags (2026-11-22: zod 3 installed, lockfile said 4).
function mismatches(dir) {
    const installedFile = join(dir, 'node_modules', '.package-lock.json');
    if (!existsSync(installedFile)) return null;
    const installed = JSON.parse(readFileSync(installedFile, 'utf8')).packages ?? {};
    const wanted = JSON.parse(readFileSync(join(here, 'package-lock.json'), 'utf8')).packages ?? {};
    const diff = [];
    for (const [key, meta] of Object.entries(wanted)) {
        if (!key || meta.link) continue;
        const got = installed[key];
        if (!got && meta.optional) continue; // other platforms' builds
        if (!got || got.version !== meta.version) diff.push(`${key.replace(/^.*node_modules\//, '')} ${got?.version ?? 'missing'} (wants ${meta.version})`);
    }
    return diff;
}
const nm = join(here, 'node_modules');
if (existsSync(nm)) {
    const diff = mismatches(here);
    report.push(`node_modules: already present${lstatSync(nm).isSymbolicLink() ? ' (link)' : ''}; ${diff === null ? 'no install record' : `${diff.length} version(s) differ from the lockfile`}.`);
} else {
    const forced = opt('--link');
    const candidates = forced
        ? [resolve(forced)]
        : worktrees.filter((d) => d !== here && existsSync(join(d, 'node_modules')) && !lstatSync(join(d, 'node_modules')).isSymbolicLink());
    const ranked = candidates
        .map((dir) => ({ dir, diff: mismatches(dir) }))
        .filter((c) => c.diff !== null)
        .sort((a, b) => a.diff.length - b.diff.length);
    const best = ranked[0];
    if (best && (best.diff.length === 0 || forced)) {
        symlinkSync(join(best.dir, 'node_modules'), nm, 'junction');
        report.push(`node_modules: linked to ${best.dir} (${best.diff.length} version(s) differ).`);
    } else if (best) {
        report.push(`node_modules: no exact match. Closest is ${best.dir} with ${best.diff.length} difference(s), e.g. ${best.diff.slice(0, 3).join('; ')}.`);
        report.push('  Ask the user: link it anyway (--link <dir>) or run npm ci here.');
    } else report.push('node_modules: no checkout with installed packages found. Ask before running npm ci.');
}

// 4. .env.local is gitignored, so a new worktree has none.
const env = join(here, '.env.local');
if (existsSync(env)) report.push('.env.local: present.');
else if (existsSync(join(main, '.env.local'))) {
    copyFileSync(join(main, '.env.local'), env);
    report.push('.env.local: copied from the main checkout.');
} else report.push('.env.local: missing, and the main checkout has none either.');

console.log(report.join('\n'));
console.log(`
Dev server: npx next dev --webpack -p <port>   (Turbopack rejects the node_modules link)
Before committing: git checkout -- AGENTS.md   (next dev appends a block), and stage files by name.`);
