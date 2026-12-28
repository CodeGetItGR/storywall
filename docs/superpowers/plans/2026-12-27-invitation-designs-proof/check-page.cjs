// Opens the proof's page in Chromium and WebKit and says pass or fail for the page as a whole: which sections are there, their
// words, pictures and links, what a tap does, and what leaves the page. The family's own checks are in check.cjs.
// node check-page.cjs <folder of playwright-core> <address of the page> <folder for pictures>
const [, , playwright, address, out] = process.argv;
const { chromium, webkit } = require(playwright);
const checkAlbum = require('./check-album.cjs');
const checkCurtain = require('./check-curtain.cjs');
const checkGame = require('./check-game.cjs');
const checkKeys = require('./check-keys.cjs');
const checkRsvp = require('./check-rsvp.cjs');
const checkTrain = require('./check-train.cjs');
const checkWishes = require('./check-wishes.cjs');
require('fs').mkdirSync(out, { recursive: true });

// Grows with the page, in the page's order.
const SECTIONS = ['cover', 'invitation', 'countdown', 'parents', 'godparents', 'schedule', 'places', 'game', 'photos', 'wishes', 'gift', 'rsvp'];
const HEADINGS = {
    el: [
        'Ευάγγελος',
        'Η παράσταση αρχίζει σε',
        'Ο θίασός μας',
        'Οι νονοί',
        'Το πρόγραμμα',
        'Πού θα μας βρείτε',
        'Σκάστε τα μπαλόνια!',
        'Το άλμπουμ μου',
        'Μια ευχή στον ουρανό',
        'Για το δώρο μου',
        'Σας κρατάμε θέση;',
    ],
    en: [
        'Ευάγγελος',
        'The show starts in',
        'Our troupe',
        'Godparents',
        'The schedule',
        'Where to find us',
        'Pop the balloons!',
        'My album',
        'A wish in the sky',
        'For my gift',
        'Shall we save you a seat?',
    ],
};
const STARTS_AT = Date.parse('2027-05-09T20:00:00+03:00');
let failed = 0;

async function inBrowser(name, type, width) {
    const lines = [];
    const say = (what, fine, seen = '') => {
        if (!fine) failed += 1;
        lines.push(`${fine ? 'pass' : 'FAIL'}  ${name} ${width}  ${what}${fine ? '' : `  (${JSON.stringify(seen)})`}`);
    };
    const browser = await type.launch();
    // A page as it arrives, its curtain closed. prepare: what to do before it is asked for.
    const arrive = async (query, options, prepare) => {
        const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 700, ...options });
        const page = await context.newPage();
        const errors = [];
        const away = new Set();
        page.on('pageerror', (error) => errors.push(String(error)));
        page.on('console', (message) => {
            const text = `${message.text()} ${message.location().url}`;
            if (message.type() === 'error' && !/interactive-widget|\/_vercel\//.test(text)) errors.push(text);
        });
        page.on('request', (request) => {
            const url = new URL(request.url());
            // Vercel puts its own toolbar on every preview: it isn't ours, and a real page has none.
            const toolbar = url.hostname === 'vercel.live' && address.includes('.vercel.app');
            if (/^https?:$/.test(url.protocol) && url.origin !== new URL(address).origin && !toolbar) away.add(url.origin);
        });
        await prepare?.(page);
        const answer = await page.goto(address + query);
        await page.waitForSelector('.dz_root section', { timeout: 60_000 });
        return { page, errors, away, answer, close: () => context.close() };
    };
    const open = async (query, options) => {
        const arrived = await arrive(query, options);
        if (!query.includes('edit')) await checkCurtain.openCurtain(arrived.page);
        return arrived;
    };
    const scrollThrough = async (page) => {
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < height; y += 400) {
            await page.evaluate((top) => scrollTo(0, top), y);
            await page.waitForTimeout(180);
        }
        await page.waitForTimeout(900);
    };
    const headings = (page) =>
        page
            .locator('.dz_root')
            .evaluate((root) => [...root.querySelectorAll('h1, h2')].map((one) => (one.querySelector('.dz_sr') ?? one).textContent.trim()));

    await checkCurtain(arrive, say, name);

    const guest = await open('');
    const { page } = guest;
    await scrollThrough(page);
    const sections = await page.locator('[data-dz-section]').evaluateAll((all) => all.map((one) => one.dataset.dzSection));
    say('the sections, in order', JSON.stringify(sections) === JSON.stringify(SECTIONS), sections);
    const greek = await headings(page);
    say('the headings in Greek', JSON.stringify(greek) === JSON.stringify(HEADINGS.el), greek);
    say('one h1', (await page.locator('.dz_root h1').count()) === 1);

    const pictures = await page
        .locator('.dz_root img')
        .evaluateAll((all) =>
            all.filter((one) => !one.naturalWidth || (!one.alt.trim() && !one.closest('[aria-hidden="true"]'))).map((one) => one.className),
        );
    say('every picture has loaded and has its words', pictures.length === 0, pictures);
    const twice = await page.evaluate(() => {
        const ids = [...document.querySelectorAll('.dz_root [id]')].map((one) => one.id);
        return ids.filter((id, index) => ids.indexOf(id) !== index);
    });
    say('no id twice', twice.length === 0, twice);
    const nameless = await page
        .locator('.dz_root button, .dz_root a')
        .evaluateAll((all) => all.filter((one) => !(one.getAttribute('aria-label') ?? one.textContent).trim()).map((one) => one.className));
    say('every button and link has a name', nameless.length === 0, nameless);

    // The countdown tells the right time and goes on
    const countdown = page.locator('[data-dz-section="countdown"]');
    await countdown.evaluate((one) => one.scrollIntoView({ block: 'center' }));
    const read = () =>
        countdown.evaluate((one) =>
            [...one.querySelectorAll('.dz_sr')]
                .map((text) => text.textContent.trim())
                .filter((text) => /^\d+$/.test(text))
                .map(Number),
        );
    const first = await read();
    const left = Math.floor((STARTS_AT - Date.now()) / 1000);
    const told = first[0] * 86_400 + first[1] * 3_600 + first[2] * 60 + first[3];
    say('the countdown is right', first.length === 4 && Math.abs(told - left) <= 2, { first, left });
    await page.waitForTimeout(2_100);
    say('the countdown goes on', JSON.stringify(await read()) !== JSON.stringify(first), first);
    const places = await countdown.locator('.dz-unit').evaluateAll((all) => all.map((one) => getComputedStyle(one.querySelector('[data-letter]')).minWidth));
    say('only the seconds stand in places of one width', places.length === 4 && places.every((least, index) => Number.parseFloat(least) > 0 === (index === 3)), places);

    // The maps
    const maps = await page
        .locator('[data-dz-section="places"] a')
        .evaluateAll((all) =>
            all.map((one) => ({
                host: new URL(one.href).host,
                target: one.target,
                rel: one.rel,
                name: one.getAttribute('aria-label') ?? one.textContent.trim(),
            })),
        );
    say(
        'two map buttons, each opening its own tab',
        maps.length === 2 &&
            maps.every((one) => /google\./.test(one.host) && one.target === '_blank' && /noopener|noreferrer/.test(one.rel)) &&
            maps[0].name !== maps[1].name,
        maps,
    );

    await checkTrain(page, say);
    if (name === 'chromium' && width < 700) await checkTrain.checkFinger(page, say);
    await checkGame(page, say);
    await checkAlbum(page, say);
    await checkWishes(page, say);
    await checkAlbum.checkGift(page, say);
    await checkRsvp(page, say);

    // The cover's tricks
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
    const cover = page.locator('[data-dz-section="cover"]');
    for (const figure of ['tent', 'clown', 'elephant']) {
        const button = cover.locator(`button.dz-${figure}`);
        const found = await button.count();
        if (found) await button.first().click({ force: true });
        await page.waitForTimeout(120);
        say(`the ${figure} plays`, found === 1 && (await cover.locator(`.dz-${figure}[data-play]`).count()) === 1, { found });
        if (figure === 'tent') {
            await page.waitForTimeout(350);
            say('the tent throws stars', (await page.locator('.dz_star').count()) > 0);
        }
        await page.screenshot({ path: `${out}/${name}-${width}-${figure}.png` });
        await page.waitForFunction(() => !document.querySelector('[data-dz-section="cover"] [data-play]'), undefined, { timeout: 8_000 });
    }
    say('nothing sticks out', (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    // As a designer might hang a moon out of the last section.
    const under = await page.evaluate(() => {
        const [frame, root] = ['.dz_frame', '.dz_root'].map((name) => document.querySelector(name));
        const moon = root.lastElementChild.appendChild(document.createElement('i'));
        moon.style.cssText = 'position:absolute;bottom:-120px;right:-120px;width:240px;height:240px';
        const { scrollWidth, scrollHeight } = document.documentElement;
        moon.remove();
        return { wider: scrollWidth - innerWidth, longer: scrollHeight - Math.ceil(frame.getBoundingClientRect().bottom + scrollY) };
    });
    say('what hangs out of the last section adds nothing to the page', under.wider <= 0 && under.longer <= 0, under);
    const zooming = await page.locator('.dz_root button, .dz_root a').evaluateAll((all) => all.filter((one) => getComputedStyle(one).touchAction !== 'manipulation').map((one) => one.textContent));
    say('two quick taps on a button never zoom the page', zooming.length === 0, zooming);
    say('nothing is asked of another address', guest.away.size === 0, [...guest.away]);
    say('no errors', guest.errors.length === 0, guest.errors);
    const robots = `${guest.answer.headers()['x-robots-tag'] ?? ''} ${await page.locator('meta[name="robots"]').first().getAttribute('content')}`;
    say('search engines are told to stay out', /noindex/.test(robots), robots);
    await guest.close();

    // With a mouse, also where the screen is small.
    const english = await open('?lang=en', { reducedMotion: 'reduce', hasTouch: false });
    await scrollThrough(english.page);
    const inEnglish = await headings(english.page);
    say('the headings in English', JSON.stringify(inEnglish) === JSON.stringify(HEADINGS.en), inEnglish);
    say('with movement off nothing moves', (await english.page.evaluate(() => document.getAnimations().length)) === 0);
    await checkGame.atRest(english.page, say);
    await checkWishes.atRest(english.page, say);
    await checkAlbum.checkGiftAtRest(english.page, say);
    await checkRsvp.atRest(english.page, say);
    await english.page.evaluate(() => scrollTo(0, 0));
    await english.page.screenshot({ path: `${out}/${name}-${width}-whole.png`, fullPage: true });
    await english.close();

    const keys = await open('?lang=en', { reducedMotion: 'reduce', hasTouch: false });
    await checkKeys(keys.page, say, name);
    await keys.close();

    const absent = await open('');
    await checkRsvp.afterNo(absent.page, say);
    await absent.close();

    const host = await open('?edit=1');
    await host.page.locator('.dz-present').waitFor();
    await checkWishes.forHost(host.page, say);
    await checkAlbum.checkGiftForHost(host.page, say);
    await checkRsvp.forHost(host.page, say);
    await host.close();

    await browser.close();
    return lines;
}

(async () => {
    // A server that has just started builds these when they are first asked for, and then loads every open page again: in the
    // middle of a check.
    for (const one of [address, new URL('/manifest.webmanifest', address)]) await (await fetch(one)).text();
    const all = await Promise.all([inBrowser('chromium', chromium, 390), inBrowser('webkit', webkit, 390), inBrowser('chromium', chromium, 1280)]);
    console.log(all.flat().join('\n'));
    console.log(failed ? `${failed} FAILED` : `all ${all.flat().length} pass`);
    process.exit(failed ? 1 : 0);
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
