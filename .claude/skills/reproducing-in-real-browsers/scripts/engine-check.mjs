#!/usr/bin/env node
// Opens a page in a real engine outside the browser pane and reports what it sees:
// WebKit with an iPhone profile (Safari's engine, not iOS itself), or the installed Chrome with a
// phone profile. Uses the repo's playwright-core and the browsers already in %LOCALAPPDATA%\ms-playwright
// or the installed Chrome. Nothing is downloaded.
//
//   node engine-check.mjs http://localhost:3101/el --out el-webkit.png
//   node engine-check.mjs http://localhost:3101/demo/wedding --engine chrome --wait-sw --sample "header img" --steps 12
//   node engine-check.mjs https://staging.storywall.gr/el --eval "CSS.supports('height','100svh')"
// Options:
//   --engine webkit|chrome      default webkit (iPhone 13); chrome uses Pixel 7
//   --device "<Playwright device name>"   override the profile
//   --out shot.png [--full]     save a screenshot (viewport, or the full page)
//   --eval "<expression>"       print the value of a JS expression after load
//   --wait-sw                   wait until a service worker controls the page (the demo's MSW)
//   --sample "<css selector>"   scroll in steps and print the element's transform, opacity and top
//   --steps 10 --step 300       number and size (px) of the scroll steps for --sample
//   --wait 1500                 ms to wait after load
//   --login alice@test.local    sign in first with a seeded local account (localhost only). The password
//                               is read from --seed-file at run time and never printed.
//   --seed-file <DevDataSeeder.java>   default: the main backend checkout's
//   --video <dir>               record a .webm of the run (uses Playwright's installed ffmpeg)

import { readFileSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright-core';

const argv = process.argv.slice(2);
const url = argv.find((a) => /^https?:\/\//.test(a));
if (!url || argv.includes('--help')) {
    console.log('Usage: node engine-check.mjs <url> [--engine webkit|chrome] [--device name] [--out file] [--full] [--eval js] [--wait-sw] [--sample selector] [--steps n] [--step px] [--wait ms]');
    process.exit(url ? 0 : 1);
}
const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : fallback;
};
const engine = opt('--engine', 'webkit');
const deviceName = opt('--device', engine === 'webkit' ? 'iPhone 13' : 'Pixel 7');
const device = devices[deviceName];
if (!device) throw new Error(`Unknown device "${deviceName}".`);

const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const videoDir = opt('--video');
const context = await browser.newContext({ ...device, ...(videoDir ? { recordVideo: { dir: videoDir, size: device.viewport } } : {}) });
const page = await context.newPage();
const logs = [];
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && logs.push(`console: ${m.text()}`));

try {
    const login = opt('--login');
    if (login) {
        const target = new URL(url);
        if (!['localhost', '127.0.0.1'].includes(target.hostname)) throw new Error('--login is only for local dev servers with seeded accounts.');
        const seedFile = opt('--seed-file', 'C:/Users/User/IdeaProjects/event_social_media/src/main/java/event_social_media/config/DevDataSeeder.java');
        const password = readFileSync(seedFile, 'utf8').match(/SEED_PASSWORD\s*=\s*"([^"]+)"/)?.[1];
        if (!password) throw new Error(`No SEED_PASSWORD in ${seedFile}.`);
        await page.goto(`${target.origin}/login`, { waitUntil: 'load', timeout: 120_000 });
        // The login route only takes same-origin requests, so sign in from inside the page.
        const status = await page.evaluate(
            async ([email, pw]) =>
                (await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: pw }) })).status,
            [login, password],
        );
        if (status !== 200) throw new Error(`Sign-in as ${login} answered ${status}. On the shared database another session may hold the account, or its password differs from the seed.`);
        console.log(`Signed in as ${login}.`);
    }

    const res = await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
    console.log(`${engine} (${deviceName}, ${device.viewport.width}x${device.viewport.height}) ${res?.status()} ${page.url()}`);
    if (argv.includes('--wait-sw')) {
        await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 60_000 });
        console.log('Service worker controls the page.');
    }
    await page.waitForTimeout(Number(opt('--wait', 1500)));

    const expr = opt('--eval');
    if (expr) console.log(`eval: ${JSON.stringify(await page.evaluate(expr))}`);

    const selector = opt('--sample');
    if (selector) {
        const steps = Number(opt('--steps', 10));
        const step = Number(opt('--step', 300));
        // Mobile WebKit has no mouse wheel, so scroll from inside the page. The scroller may be an inner
        // element (the demo shell is h-dvh): take the one with the most room to scroll.
        const scroller = () => {
            const root = document.scrollingElement;
            const all = [root, ...document.querySelectorAll('*')].filter(
                (e) => e && e.scrollHeight - e.clientHeight > 50 && (e === root || /(auto|scroll)/.test(getComputedStyle(e).overflowY)),
            );
            return all.sort((a, b) => b.scrollHeight - b.clientHeight - (a.scrollHeight - a.clientHeight))[0] ?? root;
        };
        await page.evaluate(`window.__scroller = (${scroller.toString()})()`);
        console.log('step  scroll  top  opacity  transform');
        for (let i = 0; i <= steps; i++) {
            if (i > 0) await page.evaluate((px) => window.__scroller.scrollBy(0, px), step);
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
            await page.waitForTimeout(150);
            const s = await page.evaluate((sel) => {
                const el = document.querySelector(sel);
                const scrolled = Math.round(window.__scroller.scrollTop);
                if (!el) return { scrolled, missing: true };
                const cs = getComputedStyle(el);
                return { scrolled, top: Math.round(el.getBoundingClientRect().top), opacity: cs.opacity, transform: cs.transform };
            }, selector);
            console.log(s.missing ? `${i}  ${s.scrolled}  (no element matches "${selector}")` : `${i}  ${s.scrolled}  ${s.top}  ${s.opacity}  ${s.transform}`);
        }
    }

    const out = opt('--out');
    if (out) {
        await page.screenshot({ path: out, fullPage: argv.includes('--full') });
        console.log(`Saved ${out}`);
    }
} finally {
    if (logs.length) console.log(`Errors on the page (${logs.length}):\n  ${logs.slice(0, 10).join('\n  ')}`);
    await context.close(); // writes the video
    if (videoDir) console.log(`Video: ${await page.video().path()}`);
    await browser.close();
}
