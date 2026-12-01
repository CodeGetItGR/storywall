#!/usr/bin/env node
// A throwaway Postgres for a signed-in local check that must not touch the shared storywall-db:
// when :3000/:8080 belong to other sessions, or the branch adds a Flyway migration that would
// stop other branches' backends from starting on the shared database.
//
//   node isolated-stack.mjs up      start the database and print the backend + dev server commands
//   node isolated-stack.mjs down    remove the database container (its data goes with it)
// Options: --db-port 5544 --api-port 8095 --web-port 3105
//          --backend C:/Users/User/IdeaProjects/event_social_media (or a backend worktree)

import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const action = argv[0];
if (!['up', 'down'].includes(action)) {
    console.log('Usage: node isolated-stack.mjs up|down [--db-port 5544] [--api-port 8095] [--web-port 3105] [--backend <path>]');
    process.exit(action ? 1 : 0);
}
const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : fallback;
};
const dbPort = opt('--db-port', '5544');
const apiPort = opt('--api-port', '8095');
const webPort = opt('--web-port', '3105');
const MAIN_BACKEND = 'C:/Users/User/IdeaProjects/event_social_media';
const backend = opt('--backend', MAIN_BACKEND).replace(/\\/g, '/');
const name = `storywall-check-${dbPort}`;
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (action === 'down') {
    docker('rm', '-f', name);
    console.log(`Removed ${name}.`);
    process.exit(0);
}

// Ports in use by someone else stop here, before anything starts.
const listening = (port) =>
    execFileSync(
        'powershell.exe',
        // Get-NetTCPConnection fails when nothing listens, so end with exit 0 and read the output.
        ['-NoProfile', '-NonInteractive', '-Command', `$c = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $c.OwningProcess }; exit 0`],
        { encoding: 'utf8' },
    ).trim();
const exists = docker('ps', '-a', '--filter', `name=^${name}$`, '--format', '{{.Names}}') === name;
const taken = [...(exists ? [] : [dbPort]), apiPort, webPort].filter((p) => listening(p));
if (taken.length) {
    console.error(`Port(s) ${taken.join(', ')} already in use (see port-owner.mjs ${taken.join(' ')}). Pick others with --db-port/--api-port/--web-port.`);
    process.exit(1);
}

// The backend's main checkout changes branch under you; say which commit will run.
try {
    const branch = execFileSync('git', ['-C', backend, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
    const behind = execFileSync('git', ['-C', backend, 'rev-list', '--count', 'HEAD..origin/staging'], { encoding: 'utf8' }).trim();
    console.log(`Backend ${backend} is on ${branch}, ${behind} commit(s) behind origin/staging (as last fetched).`);
    if (backend === MAIN_BACKEND) console.log('  That is the main backend checkout: other sessions switch its branch and share its build/. Prefer --backend <a worktree at the commit you need>.');
} catch {
    console.log(`Could not read the backend's branch at ${backend}.`);
}

if (exists) {
    console.log(`${name} already exists; reusing it (run "down" first for an empty database).`);
    docker('start', name);
} else {
    docker(
        'run', '-d', '--name', name, '-p', `${dbPort}:5432`,
        '-e', 'POSTGRES_DB=event_social_media', '-e', 'POSTGRES_USER=event_social_media', '-e', 'POSTGRES_PASSWORD=event_social_media',
        'postgis/postgis:17-3.5',
    );
}
let ready = false;
for (let i = 0; i < 60 && !ready; i++) {
    await sleep(1000);
    try {
        // Over TCP: during first start the image runs a socket-only temporary server for its init scripts.
        docker('exec', name, 'pg_isready', '-h', '127.0.0.1', '-U', 'event_social_media', '-d', 'event_social_media');
        ready = true;
    } catch {
        /* still starting */
    }
}
if (!ready) throw new Error(`${name} did not become ready in 60 s; see: docker logs ${name}`);
console.log(`Database ${name} ready on :${dbPort}.

Backend (Git Bash, run in the background from ${backend}; bootRun does not read .env by itself,
and a backend worktree has none, so this sources the main backend checkout's):
  set -a; . ${MAIN_BACKEND}/.env; set +a; \\
  SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:${dbPort}/event_social_media \\
  SPRING_DATASOURCE_USERNAME=event_social_media SPRING_DATASOURCE_PASSWORD=event_social_media \\
  SERVER_PORT=${apiPort} CORS_ALLOWED_ORIGINS=http://localhost:${webPort} APP_SEED_ENABLED=true \\
  APP_MAIL_ENABLED=false NEWSLETTER_ENABLED=false NOTIFICATIONS_SWEEP_ENABLED=false \\
  METRICS_DIGEST_ENABLED=false METRICS_RECONCILE_ENABLED=false \\
  ./gradlew bootRun

Ready when http://localhost:${apiPort}/api/config answers 200 (about a minute).

Dev server (from the storywall worktree, in the background):
  NEXT_PUBLIC_API_BASE_URL=http://localhost:${apiPort} npx next dev --webpack -p ${webPort}
Sign in at http://localhost:${webPort}/login.

Seeded accounts (admin@, alice@ host, bob@, carol@ ... @test.local) use SEED_PASSWORD from
${backend}/src/main/java/event_social_media/config/DevDataSeeder.java. Read it there; never paste it in chat.
When done: stop both processes, then node isolated-stack.mjs down --db-port ${dbPort}`);
