// Opens the proof's page in Chromium and WebKit and says pass or fail for everything a guest and a host do on the parents
// and the godparents. Other sections have figures of the same names, so everything is looked for in these two (.dz-cast).
// node check.cjs <folder of playwright-core> <address of the page> <folder for pictures>
const [, , playwright, address, out] = process.argv;
const { chromium, webkit } = require(playwright);
const { openCurtain } = require('./check-curtain.cjs');
require('fs').mkdirSync(out, { recursive: true });

const FIGURES = ['tiger', 'horse', 'elephant', 'lion'];
let failed = 0;

async function inBrowser(name, type) {
    const lines = [];
    const say = (what, fine, seen = '') => {
        if (!fine) failed += 1;
        lines.push(`${fine ? 'pass' : 'FAIL'}  ${name}  ${what}${fine ? '' : `  (${JSON.stringify(seen)})`}`);
    };
    const browser = await type.launch();
    const open = async (query, options) => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...options });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(String(error)));
        // WebKit doesn't know a viewport setting every page of the app has, and only Vercel serves its own scripts.
        page.on('console', (message) => {
            const text = `${message.text()} ${message.location().url}`;
            if (message.type() === 'error' && !/interactive-widget|\/_vercel\//.test(text)) errors.push(text);
        });
        await page.addInitScript(() => {
            window.plays = [];
            new MutationObserver((all) =>
                all.forEach(({ target }) => {
                    if (target.dataset?.play !== undefined && target.closest('.dz-cast')) {
                        window.plays.push(target.className.match(/dz-(tiger|horse|elephant|lion)/)?.[1]);
                        window.playedAt = performance.now();
                    }
                    const stars = [...document.querySelectorAll('.dz_star')];
                    if (stars.length)
                        window.stars ||= { after: performance.now() - window.playedAt, colors: new Set(stars.map((star) => star.style.background)).size };
                }),
            ).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-play'], childList: true });
        });
        await page.goto(address + query);
        await page.waitForSelector('.dz_root section', { timeout: 60_000 });
        if (!query.includes('edit')) await openCurtain(page);
        return { page, errors, close: () => context.close() };
    };
    const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const scrollThrough = async (page) => {
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < height; y += 260) {
            await page.evaluate((top) => scrollTo(0, top), y);
            await page.waitForTimeout(350);
        }
    };
    // A figure that left the screen in the middle of its movement waits there, so the guest comes back to both.
    const rest = async (page) => {
        for (const section of ['parents', 'godparents']) {
            await page.locator(`[data-dz-section="${section}"]`).evaluate((element) => element.scrollIntoView({ block: 'center' }));
            await page.waitForFunction((name) => !document.querySelector(`[data-dz-section="${name}"] .dz-cast [data-play]`), section, {
                timeout: 8_000,
            });
        }
    };

    // A guest scrolls down and taps
    const guest = await open('');
    await scrollThrough(guest.page);
    await rest(guest.page);
    const alone = await guest.page.evaluate(() => window.plays.splice(0).sort());
    say('each figure plays once by itself', JSON.stringify(alone) === JSON.stringify([...FIGURES].sort()), alone);
    say('everything has appeared', (await guest.page.locator('[data-appear]:not([data-seen])').count()) === 0);
    // From here on only a tap throws some.
    await guest.page.waitForFunction(() => !document.querySelector('.dz_star'));
    await guest.page.evaluate(() => (window.stars = false));
    for (const figure of FIGURES) {
        const button = guest.page.locator(`.dz-cast .dz-${figure}`);
        // Not scrollIntoViewIfNeeded: it waits for the figure to hold still, and the elephant never does.
        await button.evaluate((element) => element.scrollIntoView({ block: 'center' }));
        await button.tap({ force: true });
        await button.tap({ force: true });
        await guest.page.waitForTimeout(150);
        await guest.page.screenshot({ path: `${out}/${name}-${figure}.png` });
        await rest(guest.page);
    }
    const tapped = await guest.page.evaluate(() => window.plays.splice(0));
    say('a tap plays a figure, and a second one meanwhile does nothing', JSON.stringify(tapped) === JSON.stringify(FIGURES), tapped);
    const stars = await guest.page.evaluate(() => window.stars);
    say('the lion throws stars in five colours', stars.colors === 5, stars);
    say('and only when its hat lands', stars.after > 1_050 && stars.after < 1_400, stars);
    await guest.page.locator('.dz-cast .dz-lion').press('Enter');
    say('Enter plays a figure', (await guest.page.evaluate(() => window.plays.splice(0)))[0] === 'lion');
    await guest.page.evaluate(() => scrollTo(0, 0));
    await guest.page.waitForTimeout(400);
    const moving = await guest.page.evaluate(
        () =>
            document.getAnimations().filter((one) => one.playState === 'running' && one.effect.target.closest('[data-dz-section="godparents"]'))
                .length,
    );
    say('a section off screen rests', moving === 0, moving);
    say('nothing sticks out at 390 px', (await wide(guest.page)) <= 0, await wide(guest.page));
    say('no errors', guest.errors.length === 0, guest.errors);
    await guest.close();

    // Other widths, drawn whole
    for (const [width, card] of [
        [360, 153],
        [1280, 225],
    ]) {
        const other = await open('', { viewport: { width, height: 900 }, isMobile: false });
        await scrollThrough(other.page);
        say(`nothing sticks out at ${width} px`, (await wide(other.page)) <= 0, await wide(other.page));
        const cards = await other.page.locator('.dz-cast > *').evaluateAll((all) => all.map((one) => one.offsetWidth));
        say(`the cards are as wide as the designer’s at ${width} px`, cards.length === 4 && cards.every((wide) => Math.abs(wide - card) <= 1), cards);
        await other.page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true });
        await other.close();
    }

    // Movement off
    const still = await open('', { reducedMotion: 'reduce' });
    await scrollThrough(still.page);
    await still.page.locator('.dz-cast .dz-tiger').tap({ force: true });
    const calm = await still.page.evaluate(() => ({
        // Chromium lets a scrollbar's colour go over to the same colour, for a millisecond, when the focus moves.
        moving: document.getAnimations().filter((one) => one.transitionProperty !== 'scrollbar-color').length,
        plays: window.plays.length,
        hidden: [...document.querySelectorAll('[data-appear]')].filter((one) => getComputedStyle(one).opacity !== '1').length,
    }));
    say('with movement off all shows and nothing moves', calm.moving + calm.plays + calm.hidden === 0, calm);
    await still.close();

    // The host types
    const host = await open('?edit=1');
    await host.page.locator('.dz-name', { hasText: 'Σταύρος' }).click();
    const box = host.page.getByRole('textbox').first();
    await box.waitFor();
    await box.press('End');
    await host.page.keyboard.type(' Μ.');
    const look = await box.evaluate((element) => {
        const own = getComputedStyle(element);
        return { text: element.textContent, color: own.color, size: own.fontSize };
    });
    say('typing in a name keeps its look', look.text === 'Σταύρος Μ.' && look.color === 'rgb(196, 58, 44)' && look.size === '22px', look);
    await host.page.screenshot({ path: `${out}/${name}-typing.png` });
    say('no errors while typing', host.errors.length === 0, host.errors);
    await host.close();

    const english = await open('?lang=en');
    say('English', (await english.page.locator('[data-dz-section="parents"] h2').textContent()) === 'Our troupe');
    await english.close();
    await browser.close();
    return lines;
}

(async () => {
    const answer = await fetch(address);
    const html = await answer.text();
    const all = await Promise.all([inBrowser('chromium', chromium), inBrowser('webkit', webkit)]);
    if (answer.status !== 200 || !/noindex/.test(html)) failed += 1;
    console.log([`${answer.status}, noindex: ${/noindex/.test(html)}`, ...all.flat(), failed ? `${failed} FAILED` : 'all pass'].join('\n'));
    process.exit(failed ? 1 : 0);
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
