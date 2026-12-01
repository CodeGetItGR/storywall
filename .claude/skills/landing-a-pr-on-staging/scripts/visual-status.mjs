#!/usr/bin/env node
// One read of where a PR stands before it lands on staging: how far behind staging it is,
// the visual-regression check, the visual comment (report link, who approved, for which head),
// and every capture in the report sorted into known noise vs real changes. Read-only.
//
//   node visual-status.mjs 456
//   node visual-status.mjs 456 --repo CodeGetItGR/storywall

import { execFileSync } from 'node:child_process';

// Captures the owner agreed may merge without asking (2026-11-15, 2026-11-17), up to these sizes.
// They still get listed to the owner after the merge. Anything else needs the owner's tick.
const KNOWN_NOISE = [
    { title: 'Admin/Campaigns/Campaign', maxPercent: 0.08, what: 'chart date labels' },
    { title: 'Admin/Campaigns/LinkPicker', name: /partner and other/i, maxPercent: 0.05, what: 'hover tooltip' },
    { title: 'SaveMyDate/Media/GallerySection', maxPercent: 0.03, what: 'carousel' },
    { title: 'SaveMyDate/Editor/GallerySettings', name: /uploading/i, maxPercent: 0.05, what: '"Uploading" spinner' },
];

const argv = process.argv.slice(2);
const pr = argv.find((a) => /^\d+$/.test(a));
if (!pr || argv.includes('--help')) {
    console.log('Usage: node visual-status.mjs <pr number> [--repo owner/name]');
    process.exit(pr ? 0 : 1);
}
const repoIndex = argv.indexOf('--repo');
const repo = repoIndex >= 0 ? argv[repoIndex + 1] : 'CodeGetItGR/storywall';
const gh = (args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const view = JSON.parse(
    gh(['pr', 'view', pr, '-R', repo, '--json', 'title,state,baseRefName,headRefName,headRefOid,mergeable,mergeStateStatus,comments,statusCheckRollup']),
);
const short = (sha) => (sha ?? '').slice(0, 8);
console.log(`#${pr} ${view.title}`);
console.log(`${view.headRefName} -> ${view.baseRefName}, head ${short(view.headRefOid)}, ${view.state}, mergeable: ${view.mergeable} (${view.mergeStateStatus})`);

// The worktree that has the PR's branch checked out. Folder names often don't match the branch.
try {
    const porcelain = execFileSync('git', ['worktree', 'list', '--porcelain'], { encoding: 'utf8' });
    const hit = porcelain
        .split(/\r?\n\r?\n/)
        .find((block) => block.split(/\r?\n/).includes(`branch refs/heads/${view.headRefName}`));
    const dir = hit?.match(/^worktree (.+)$/m)?.[1];
    console.log(dir ? `Worktree: ${dir}` : 'Worktree: none has this branch checked out; make one with starting-work-in-a-worktree.');
} catch {
    /* not inside the repo */
}

const cmp = JSON.parse(
    gh(['api', `repos/${repo}/compare/${view.baseRefName}...${view.headRefOid}`, '--jq', '{ahead: .ahead_by, behind: .behind_by}']),
);
console.log(`Branch: ${cmp.ahead} ahead, ${cmp.behind} behind ${view.baseRefName}${cmp.behind ? ' -> update it with origin/' + view.baseRefName + ' before merging' : ''}`);

const check = view.statusCheckRollup.find((c) => (c.name ?? c.context) === 'visual-regression');
const checkState = check ? (check.conclusion || check.status || check.state || 'unknown').toUpperCase() : 'MISSING';
console.log(`visual-regression: ${checkState}`);

const comment = [...view.comments].reverse().find((c) => c.body.includes('<!-- visual-regression '));
if (!comment) {
    console.log('No visual comment yet (the check is still running, or nothing changed).');
    if (checkState !== 'SUCCESS') console.log('\nVerdict: wait for the check to finish.');
    else console.log(cmp.behind ? '\nVerdict: green, but update the branch and rerun the checks first.' : '\nVerdict: green.');
    process.exit(0);
}
const meta = JSON.parse(comment.body.match(/<!-- visual-regression (\{.*?\}) -->/)[1]);
const forHead = meta.headSha === view.headRefOid;
console.log(`Report: ${meta.reportUrl}`);
console.log(`Comment is for ${short(meta.headSha)}${forHead ? ' (current head)' : ' (an OLDER head; a newer run may still be going)'}; approved by: ${meta.approvedBy ?? 'nobody'}`);

let entries = [];
try {
    const manifest = await (await fetch(`${meta.reportUrl}manifest.json`)).json();
    entries = manifest.entries ?? [];
    const c = manifest.counts ?? {};
    console.log(`Captures: ${Object.entries(c).map(([k, v]) => `${v} ${k}`).join(', ')} of ${manifest.totalCaptures}`);
} catch {
    console.log('Could not read the report manifest (report deleted or not published yet).');
}

const isNoise = (e) =>
    e.state === 'changed' &&
    KNOWN_NOISE.some((n) => n.title === e.title && (!n.name || n.name.test(e.name)) && e.percent <= n.maxPercent);
const label = (e) => `${e.title} / ${e.name}, ${e.locale}, ${e.width}: ${e.state}${e.state === 'changed' ? ` ${Number(e.percent.toFixed(3))}%` : ''}`;
const noise = entries.filter(isNoise);
const failed = entries.filter((e) => e.state === 'failed' || e.error);
const real = entries.filter((e) => !isNoise(e) && !failed.includes(e));

if (failed.length) console.log(`\nFailed to render (${failed.length}) - fix the story or tag it visual-skip; this can't be approved:\n  ${failed.map(label).join('\n  ')}`);
if (real.length) console.log(`\nReal changes (${real.length}):\n  ${real.slice(0, 20).map(label).join('\n  ')}${real.length > 20 ? `\n  ... ${real.length - 20} more` : ''}`);
if (noise.length) console.log(`\nKnown noise (${noise.length}) - may merge; list these to the owner afterwards:\n  ${noise.map(label).join('\n  ')}`);

const newOnly = entries.filter((e) => e.state === 'new');
if (newOnly.length && real.length === newOnly.length) {
    console.log('\nAll real captures are "new". If stories were moved or renamed, these may be changes to an existing page with no baseline to compare.');
}

let verdict;
if (checkState === 'SUCCESS') verdict = cmp.behind ? 'green, but update the branch and rerun the checks first.' : 'green.';
else if (!forHead || ['PENDING', 'IN_PROGRESS', 'QUEUED', 'EXPECTED'].includes(checkState)) verdict = 'wait for the check on the current head to finish.';
else if (failed.length) verdict = 'blocked: a story failed to render.';
else if (meta.approvedBy) verdict = `approved by ${meta.approvedBy}${cmp.behind ? '; after a clean update you may merge without the rerun (skill step 4)' : ''}.`;
else if (cmp.behind) verdict = `update the branch first (${cmp.behind} behind). The push reruns the check; send the owner the new report, not this one.`;
else if (entries.length && real.length === 0) verdict = 'only known noise: may merge without asking; list the captures to the owner after merging.';
else verdict = `needs the owner: send them ${meta.reportUrl} and wait for their tick.`;
console.log(`\nVerdict: ${verdict}`);
