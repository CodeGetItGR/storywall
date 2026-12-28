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
    const named = await page.locator('.dz_curtain').evaluate((one) => [one.getAttribute('aria-label'), one.lang].join());
    say('a screen reader calls it by the event’s title, in the page’s language', named === 'Ευάγγελος,el', named);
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
    const after = await page.evaluate(() => {
        const { activeElement: here } = document;
        return { focus: Boolean(here.querySelector('.dz_root')), name: here.getAttribute('aria-label'), top: scrollY };
    });
    say('then it is gone, and the focus is on the page, which has a name', after.focus && after.name === 'Ευάγγελος' && after.top === 0, after);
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

    // On a phone the hover stays after a tap, and the app's own buttons fade under it.
    if (width < 700) {
        const other = await open('');
        await closed(other.page);
        await other.page.touchscreen.tap(width / 2, height * 0.75);
        await other.page.waitForTimeout(500);
        const solid = await other.page.evaluate(() => {
            const cloth = document.querySelector('.dz_curtain[data-open] .dz_curtain-tap');
            return cloth && [getComputedStyle(cloth).opacity, cloth.matches(':hover')];
        });
        say('it stays solid under a finger', solid?.join() === '1,true', solid);
        await other.close();
    }

    // On a computer whose scrollbar takes room, it is back at the tap.
    if (name === 'chromium' && width > 700) {
        const browser = await page.context().browser().browserType().launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
        const other = await browser.newPage({ viewport: { width, height } });
        await other.goto(page.url());
        await closed(other);
        const places = () =>
            other.evaluate(() => ({
                bar: innerWidth - document.documentElement.clientWidth,
                sides: ['.dz_curtain', '.dz_curtain-skip', '.dz-stage'].flatMap((one) => {
                    const { left: start, right: end } = document.querySelector(one).getBoundingClientRect();
                    return [start, end];
                }),
            }));
        const before = await places();
        await other.locator('.dz_curtain-tap').click();
        const then = await places();
        say('nothing jumps to the side when the scrollbar is back', before.bar === 0 && then.bar > 0 && before.sides.join() === then.sides.join(), { before, then });
        await browser.close();
    }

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

    // In development the page reads the design's files itself, to compile them. Any other request is for the curtain's picture.
    for (const [what, answer] of [
        ['a picture that doesn’t come', () => {}],
        ['a picture that fails', (route) => route.abort()],
    ]) {
        let asked = 0;
        const other = await open('', {}, (page) =>
            page.route('**/curtain.webp', (route) => {
                if (route.request().resourceType() === 'fetch') return route.continue();
                asked += 1;
                return answer(route);
            }),
        );
        const cover = other.page.locator('.dz-cover[data-seen]');
        const isLeftOut =
            (await isGone(other.page)) &&
            (await cover.waitFor({ timeout: 2_000 }).then(
                () => true,
                () => false,
            ));
        say(`${what} leaves the curtain out`, asked > 0 && isLeftOut, { asked, isLeftOut });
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

    // The specks come last in their section, and the design's own last element is still its last.
    const counted = await open('', {}, (page) =>
        page.route('**/design-proof/index.html', async (route) => {
            const answer = await route.fetch();
            const rules = ['last-child', 'nth-last-child(2)', 'last-of-type', 'only-child'].map((one, index) => `.troupe > :${one} { --is-${index}: yes; }`);
            await route.fulfill({ response: answer, body: (await answer.text()).replace('</style>', `${rules.join('\n')}</style>`) });
        }),
    );
    await closed(counted.page);
    // The compiler puts --my- before a design's own variables.
    const counts = await counted.page.evaluate(() => {
        const section = document.querySelector('[data-dz-section="parents"]');
        const own = [...section.children].filter((one) => one.matches('.dz'));
        const isLast = (one) => own.findLast(({ localName }) => localName === one.localName) === one;
        const should = own.map((one, index) => [index === own.length - 1, index === own.length - 2, isLast(one), false]);
        const has = own.map((one) => [0, 1, 2, 3].map((index) => getComputedStyle(one).getPropertyValue(`--my-is-${index}`).trim() === 'yes'));
        return { hasDust: section.lastElementChild.matches('.dz_dust'), own: own.length, should: should.join(' '), has: has.join(' ') };
    });
    say('the specks don’t count among the design’s own elements', counts.hasDust && counts.own > 1 && counts.should === counts.has, counts);
    await counted.close();

    const host = await open('?edit=1');
    say('a host who edits has no curtain', (await host.page.locator('.dz_curtain').count()) === 0);
    await host.close();
}

module.exports = checkCurtain;
module.exports.openCurtain = openCurtain;
