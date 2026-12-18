#!/usr/bin/env node
// Saves a full-page PNG of a public page with the installed Chrome (headless, over CDP).
// The browser pane only shows the viewport and saves nothing; this keeps a file.
// The viewport stays a normal height and the capture goes past it, because a viewport as tall
// as the page stretches every 100svh hero to the whole page.
//
//   node fullpage-shot.mjs https://staging.storywall.gr/el --width 390 --out el-390.png
//   node fullpage-shot.mjs http://localhost:3101/el --width 1280 --out el-1280.png
// Options: --width 390 | --height 900 | --out shot.png | --settle 800 (ms after scrolling) | --scale 1 (2 or 3 for sharp phone shots)
//          --chrome "C:/Program Files/Google/Chrome/Application/chrome.exe" | --port 9333

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const url = argv.find((a) => /^https?:\/\//.test(a));
if (!url || argv.includes('--help')) {
    console.log('Usage: node fullpage-shot.mjs <url> [--width 390] [--height 900] [--out shot.png] [--settle 800] [--scale 1] [--chrome path] [--port 9333]');
    process.exit(url ? 0 : 1);
}
const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : fallback;
};
const width = Number(opt('--width', 390));
const height = Number(opt('--height', 900));
const out = resolve(opt('--out', `shot-${width}.png`));
const settle = Number(opt('--settle', 800));
const scale = Number(opt('--scale', 1));
const port = Number(opt('--port', 9333));
const chromePath = opt('--chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = mkdtempSync(join(tmpdir(), 'fullpage-shot-'));
const chrome = spawn(chromePath, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });

try {
    let target;
    for (let i = 0; i < 50 && !target; i++) {
        await sleep(200);
        try {
            const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
            target = list.find((t) => t.type === 'page');
        } catch {
            /* Chrome still starting */
        }
    }
    if (!target) throw new Error(`Chrome did not open a debugging port on ${port}.`);

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
    let nextId = 1;
    const pending = new Map();
    const waiters = [];
    ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id && pending.has(msg.id)) {
            const { resolve: ok, reject } = pending.get(msg.id);
            pending.delete(msg.id);
            msg.error ? reject(new Error(msg.error.message)) : ok(msg.result);
        } else if (msg.method) waiters.filter((w) => w.method === msg.method).forEach((w) => w.resolve(msg.params));
    };
    const send = (method, params = {}) =>
        new Promise((ok, reject) => {
            const id = nextId++;
            pending.set(id, { resolve: ok, reject });
            ws.send(JSON.stringify({ id, method, params }));
        });
    const once = (method) => new Promise((r) => waiters.push({ method, resolve: r }));
    const evaluate = async (expression) =>
        (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

    const log = (m) => console.error(`[fullpage-shot] ${m}`);
    const timeout = (p, ms, label) => {
        let timer;
        const limit = new Promise((r) => {
            timer = setTimeout(() => {
                log(`${label}: gave up waiting after ${ms} ms, going on`);
                r();
            }, ms);
        });
        return Promise.race([p, limit]).finally(() => clearTimeout(timer));
    };

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 768 });
    if (width < 768) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const loaded = once('Page.loadEventFired');
    log(`opening ${url} at ${width}x${height}`);
    await send('Page.navigate', { url });
    await timeout(loaded, 30000, 'load event');

    // Scroll top to bottom so in-view animations and lazy images run, then wait (capped) for fonts and images.
    log('scrolling through the page');
    await timeout(
        evaluate(`(async () => {
            const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
            const step = innerHeight * 0.8;
            for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
            scrollTo(0, 0);
            await wait(document.fonts.ready, 5000);
            await wait(Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; }))), 8000);
        })()`),
        45000,
        'scroll and images',
    );
    await sleep(settle);
    log('capturing');

    const pageHeight = await evaluate('document.documentElement.scrollHeight');
    const shot = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width, height: pageHeight, scale: 1 },
    });
    writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log(`Saved ${out} (${width}x${pageHeight})`);
    ws.close();
} finally {
    chrome.kill();
    await sleep(300);
    try {
        rmSync(profile, { recursive: true, force: true });
    } catch {
        /* Chrome may still hold a file for a moment */
    }
}
