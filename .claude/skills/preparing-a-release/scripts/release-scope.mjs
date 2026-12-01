#!/usr/bin/env node
// Lists what a staging -> main release would ship, per GitHub repo.
// Read-only: only `gh api` / `gh pr list` calls, nothing is changed.
//
//   node release-scope.mjs                      storywall + guestwall-be
//   node release-scope.mjs --repo CodeGetItGR/storywall
//   node release-scope.mjs --head CodeGetItGR/storywall=<sha> --head CodeGetItGR/guestwall-be=<sha>
//                                               scope up to each repo's frozen commit
//   node release-scope.mjs --json               machine-readable output

import { execFileSync } from 'node:child_process';

const DEFAULT_REPOS = ['CodeGetItGR/storywall', 'CodeGetItGR/guestwall-be'];
const KEY_IN_TEXT = /\bkan-(\d+)\b/gi;
const HAS_KEY = /\bKAN-\d+/i;

function parseArgs(argv) {
    const out = { repos: [], base: 'main', head: 'staging', heads: {}, json: false, help: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--repo') out.repos.push(argv[++i]);
        else if (a === '--base') out.base = argv[++i];
        else if (a === '--head') {
            const v = argv[++i];
            const eq = v.indexOf('=');
            if (eq > 0) out.heads[v.slice(0, eq)] = v.slice(eq + 1);
            else out.head = v;
        }
        else if (a === '--json') out.json = true;
        else if (a === '--help' || a === '-h') out.help = true;
        else throw new Error(`Unknown argument: ${a}`);
    }
    if (out.repos.length === 0) out.repos = DEFAULT_REPOS;
    return out;
}

function gh(args, { quiet = false } = {}) {
    return execFileSync('gh', args, {
        encoding: 'utf8',
        maxBuffer: 256 * 1024 * 1024,
        stdio: ['ignore', 'pipe', quiet ? 'ignore' : 'inherit'],
    });
}

function lines(text) {
    return text.split('\n').filter(Boolean);
}

function jiraKeys(...texts) {
    const keys = new Set();
    for (const t of texts) {
        for (const m of String(t ?? '').matchAll(KEY_IN_TEXT)) keys.add(`KAN-${m[1]}`);
    }
    return [...keys].sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)));
}

function scope(repo, base, head) {
    const headSha = gh(['api', `repos/${repo}/commits/${head}`, '--jq', '.sha']).trim();
    const summary = JSON.parse(
        gh(['api', `repos/${repo}/compare/${base}...${headSha}`, '--jq', '{ahead: .ahead_by, behind: .behind_by}']),
    );
    const rangeShas = new Set(
        lines(gh(['api', '--paginate', `repos/${repo}/compare/${base}...${headSha}?per_page=100`, '--jq', '.commits[].sha'])),
    );

    const merged = JSON.parse(
        gh([
            'pr', 'list', '-R', repo, '--state', 'merged', '--limit', '5000',
            '--json', 'number,title,headRefName,baseRefName,mergeCommit,mergedAt',
        ]),
    )
        .filter((pr) => pr.mergeCommit && rangeShas.has(pr.mergeCommit.oid))
        .filter((pr) => pr.baseRefName !== base)
        .map((pr) => ({
            number: pr.number,
            title: pr.title,
            base: pr.baseRefName,
            branch: pr.headRefName,
            mergedAt: pr.mergedAt,
            keys: jiraKeys(pr.title, pr.headRefName),
            branchOnlyKeys: jiraKeys(pr.headRefName).filter((k) => !jiraKeys(pr.title).includes(k)),
        }))
        .sort((a, b) => a.number - b.number);

    // Flyway migrations added in the range (backend). Empty when the repo has no migration folder.
    const migrationNames = (ref) => {
        try {
            return lines(gh(['api', `repos/${repo}/contents/src/main/resources/db/migration?ref=${ref}`, '--jq', '.[].name'], { quiet: true }));
        } catch {
            return [];
        }
    };
    const baseMigrations = new Set(migrationNames(base));
    const version = (n) => Number(n.match(/^V(\d+)/)?.[1] ?? 0);
    const migrations = migrationNames(headSha)
        .filter((n) => !baseMigrations.has(n))
        .sort((a, b) => version(a) - version(b));

    // Non-merge commits on base that head lacks. Release merges (staging -> main) are expected;
    // a hotfix made straight on main is not, unless staging got the same change as a twin PR.
    const hotfixes = lines(
        gh([
            'api', `repos/${repo}/compare/${headSha}...${base}`,
            '--jq', '.commits[] | select((.parents | length) == 1) | .sha[0:8] + " " + (.commit.message | split("\\n")[0])',
        ]),
    ).map((line) => {
        const subject = line.slice(9);
        const twin = merged.find((pr) => pr.title.trim() === subject.trim());
        return { line, twin: twin?.number ?? null };
    });

    const open = JSON.parse(
        gh(['pr', 'list', '-R', repo, '--state', 'open', '--limit', '200', '--json', 'number,title,headRefName,baseRefName,isDraft']),
    )
        .filter((pr) => pr.baseRefName !== base)
        .map((pr) => ({
            number: pr.number,
            title: pr.title,
            base: pr.baseRefName,
            draft: pr.isDraft,
            keys: jiraKeys(pr.title, pr.headRefName),
        }))
        .sort((a, b) => a.number - b.number);

    const releaseKeys = jiraKeys(...merged.flatMap((pr) => pr.keys));
    const stillOpen = {};
    for (const pr of open) {
        for (const k of pr.keys) if (releaseKeys.includes(k)) (stillOpen[k] ??= []).push(pr.number);
    }

    return {
        repo, base, head, headSha,
        ahead: summary.ahead, behind: summary.behind,
        hotfixes, merged, migrations, open, releaseKeys, stillOpen,
    };
}

function printText(r) {
    console.log(`## ${r.repo}  ${r.base}...${r.head}`);
    console.log(`Release commit: ${r.headSha.slice(0, 8)} (${r.head})  |  ${r.ahead} commits ahead of ${r.base}`);
    const realHotfixes = r.hotfixes.filter((h) => !h.twin);
    for (const h of r.hotfixes.filter((x) => x.twin)) {
        console.log(`Note: ${r.base} has ${h.line}; ${r.head} has the same change as #${h.twin}.`);
    }
    if (realHotfixes.length) {
        console.log(`WARNING: ${r.base} has commits that ${r.head} lacks. Merge ${r.base} into ${r.head} with a normal PR first:`);
        for (const h of realHotfixes) console.log(`  ${h.line}`);
    }
    if (r.ahead === 0) {
        console.log('Nothing to release.\n');
        return;
    }

    console.log(`\nMerged PRs in this release (${r.merged.length}):`);
    for (const pr of r.merged) {
        // Release notes line: "#N KAN-1: Title". A title that already names a key stays as it is.
        const keyPrefix = pr.keys.length && !HAS_KEY.test(pr.title) ? `${pr.keys.join(', ')}: ` : '';
        const via = pr.base === r.head ? '' : `   [merged into ${pr.base}]`;
        console.log(`- #${pr.number} ${keyPrefix}${pr.title}${via}`);
    }

    if (r.migrations.length) console.log(`\nFlyway migrations added (${r.migrations.length}):\n  ${r.migrations.join('\n  ')}`);

    const branchOnly = new Set(r.merged.flatMap((pr) => pr.branchOnlyKeys));
    console.log(`\nJira keys: ${r.releaseKeys.map((k) => (branchOnly.has(k) ? `${k}*` : k)).join(', ') || 'none'}`);
    if (branchOnly.size) console.log('  * only in a branch name: may be an epic or a sibling ticket; check it in Jira before moving it.');
    const held = Object.entries(r.stillOpen);
    if (held.length) {
        console.log('Keys that also have open PRs (stay In Review after the release):');
        for (const [k, prs] of held) console.log(`- ${k}: ${prs.map((n) => `#${n}`).join(', ')}`);
    }

    console.log(`\nOpen PRs not in this release (${r.open.length}):`);
    for (const pr of r.open) console.log(`- #${pr.number} ${pr.title}  (into ${pr.base}${pr.draft ? ', draft' : ''})`);
    console.log('');
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
    console.log(
        'Usage: node release-scope.mjs [--repo owner/name]... [--base main] [--head staging|<sha>|owner/name=<sha>]... [--json]\n' +
            'Lists PRs whose merge commit is in base...head with their Jira keys, hotfixes on base that head lacks,\n' +
            'and open PRs left out. Defaults: both repos, main...staging.',
    );
    process.exit(0);
}
const results = args.repos.map((repo) => scope(repo, args.base, args.heads[repo] ?? args.head));
if (args.json) console.log(JSON.stringify(results, null, 2));
else results.forEach(printText);
