// The curtain, what comes in behind it, and the gold specks, for check-page.cjs. open(query, options, prepare) gives a page
// whose curtain nobody has touched yet.
const isGone = (page, timeout = 6_000) =>
    page.waitForFunction(() => !document.querySelector('.dz_curtain'), undefined, { timeout }).then(
        () => true,
        () => false,
    );
const closed = (page) => page.locator('.dz_curtain-tap').waitFor({ timeout: 60_000 });

// What a guest does first, for every other check: a tap, and the cover comes in.
async function openCurtain(page) {
    await closed(page);
    await page.locator('.dz_curtain-tap').click();
    await page.waitForFunction(() => !document.querySelector('.dz_curtain, .dz_star') && document.querySelector('.dz-cover [data-letter]'));
    await page.waitForFunction(() =>
        document
            .querySelector('.dz-cover')
            .getAnimations({ subtree: true })
            .every((one) => one.effect.getComputedTiming().endTime === Infinity),
    );
}

async function checkCurtain(open, say, name) {
    const guest = await open('');
    const { page } = guest;
    await closed(page);
    const { width, height } = page.viewportSize();
    const words = await page.locator('.dz_curtain-tap').textContent();
    say('the curtain has his line and the app’s hint', words === 'Κυρίες, κύριοι και παιδιά… Πατήστε για να ανοίξετε', words);
    const halves = await page.locator('.dz_curtain-half').evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
    const [left, right] = halves;
    say('it covers the whole screen', left.left <= 0 && right.right >= width && left.right > right.left && halves.every((one) => one.top <= 0 && one.bottom >= height), halves);
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 900);
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(400);
    const reached = [];
    for (let press = 0; press < 4; press += 1) {
        await page.keyboard.press('Tab');
        reached.push(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement.closest('.dz_curtain'))));
    }
    const isBehind = await page.evaluate(() => {
        document.querySelector('.dz_root a').focus();
        return !document.activeElement.closest('.dz_root') && scrollY === 0;
    });
    say('the page behind it can’t be scrolled or tabbed into', isBehind && reached.every(Boolean), { isBehind, reached });
    if (name === 'chromium') {
        const tree = await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree');
        const read = tree.nodes.filter((one) => !one.ignored && one.role?.value === 'heading').map((one) => one.name?.value);
        say('nor read out', read.length === 0, read);
    }
    say('nothing has appeared yet', (await page.locator('.dz_root [data-seen]').count()) === 0);

    // In a corner, far from its plate
    await page.mouse.click(12, height - 12);
    await page.waitForTimeout(900);
    const half = await page.evaluate(() => ({
        edge: document.querySelector('.dz_curtain-half')?.getBoundingClientRect().right,
        seen: document.querySelector('.dz-cover').hasAttribute('data-seen'),
    }));
    say('a tap anywhere opens it, and the cover comes in behind it', half.edge > 0 && half.edge < width * 0.4 && half.seen, half);
    await page.waitForFunction(() => document.querySelector('.dz_star'), undefined, { timeout: 3_000 }).catch(() => {});
    say('stars fly', (await page.locator('.dz_star').count()) > 20, await page.locator('.dz_star').count());
    await isGone(page);
    await page.waitForTimeout(50);
    const after = await page.evaluate(() => ({ focus: Boolean(document.activeElement.querySelector('.dz_root')), top: scrollY }));
    say('then it is gone, and the focus is on the page', after.focus && after.top === 0, after);
    await page.waitForTimeout(2_600);
    const cover = await page.locator('.dz-cover').evaluate((one) => {
        const box = (selector) => [...one.querySelectorAll(selector)].map((each) => each.getBoundingClientRect().toJSON());
        const letters = box('.dz-title [data-letter]');
        return {
            unseen: [...one.querySelectorAll('.dz-figure, [data-letter]')].filter((each) => getComputedStyle(each).opacity !== '1').length,
            isInLine: letters.every(({ top }) => Math.abs(top - letters[0].top) < 60),
            isWide: box('.dz-figure').every(({ width: across }) => across > 60),
        };
    });
    say('the troupe and every letter are in their places', cover.unseen === 0 && cover.isInLine && cover.isWide, cover);

    // The gold specks
    const dust = await page.evaluate(() => {
        const layers = [...document.querySelectorAll('.dz_root .dz_dust')];
        const states = (section) =>
            new Set(document.querySelector(`[data-dz-section="${section}"] .dz_dust`).getAnimations({ subtree: true }).map((one) => one.playState));
        return {
            layers: layers.length,
            sections: document.querySelectorAll('.dz_root section').length,
            touched: layers.some((one) => getComputedStyle(one).pointerEvents !== 'none'),
            specks: layers.every((one) => one.querySelectorAll('i').length === 20),
            here: [...states('cover')].join(),
            away: [...states('gift')].join(),
        };
    });
    say('twenty specks rise over each section, never in the way', dust.layers === dust.sections && !dust.touched && dust.specks, dust);
    say('they rest while their section is off screen', dust.here === 'running' && dust.away === 'paused', dust);
    say('nothing sticks out behind the curtain', (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    say('no errors with the curtain', guest.errors.length === 0, guest.errors);
    await guest.close();

    for (const key of ['Enter', 'Space', 'Escape', 'Skip']) {
        const other = await open('');
        await closed(other.page);
        if (key === 'Skip') await other.page.getByRole('button', { name: 'Παράλειψη' }).click();
        else await other.page.keyboard.press(key);
        await other.page.waitForTimeout(400);
        const isThere = (await other.page.locator('.dz_curtain').count()) === 1;
        const isRight = key === 'Escape' || key === 'Skip' ? !isThere : isThere && (await isGone(other.page));
        say(`${key} ${key.length > 5 || key === 'Skip' ? 'ends it at once' : 'opens it'}`, isRight, isThere);
        await other.close();
    }

    // The page's own files are read first. What is asked for after that is the curtain's picture.
    for (const [what, answer] of [
        ['a picture that doesn’t come', () => {}],
        ['a picture that fails', (route) => route.abort()],
    ]) {
        let asked = 0;
        const other = await open('', {}, (page) => page.route('**/curtain.webp', (route) => ((asked += 1) === 1 ? route.continue() : answer(route))));
        const cover = other.page.locator('.dz-cover[data-seen]');
        const isLeftOut =
            (await isGone(other.page)) &&
            (await cover.waitFor({ timeout: 2_000 }).then(
                () => true,
                () => false,
            ));
        say(`${what} leaves the curtain out`, asked > 1 && isLeftOut, { asked, isLeftOut });
        await other.close();
    }

    const calm = await open('', { reducedMotion: 'reduce' });
    await closed(calm.page);
    await calm.page.locator('.dz_curtain-tap').click();
    await calm.page.waitForTimeout(150);
    const fade = await calm.page.evaluate(() => {
        const curtain = document.querySelector('.dz_curtain');
        return curtain && { opacity: Number(getComputedStyle(curtain).opacity), slide: getComputedStyle(curtain.querySelector('.dz_curtain-half')).transform };
    });
    const isShort = await isGone(calm.page, 900);
    const specks = await calm.page.evaluate(() => [...document.querySelectorAll('.dz_dust')].filter((one) => one.offsetHeight > 0).length);
    say('with movement off it fades and doesn’t slide', fade && fade.opacity > 0 && fade.opacity < 1 && fade.slide === 'none' && isShort, { fade, isShort });
    say('and there are no specks', specks === 0, specks);
    await calm.close();

    const host = await open('?edit=1');
    say('a host who edits has no curtain', (await host.page.locator('.dz_curtain').count()) === 0);
    await host.close();
}

module.exports = checkCurtain;
module.exports.openCurtain = openCurtain;
