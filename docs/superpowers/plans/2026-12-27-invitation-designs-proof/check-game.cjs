// The balloon game's own checks, for check-page.cjs: a whole game of forty taps, what a finger may do meanwhile, what stops
// one, and a game with movement off.
const TAPS = 40;
const see = (locator) => locator.evaluate((one) => one.scrollIntoView({ block: 'center', behavior: 'instant' }));

const partsOf = (page) => {
    const section = page.locator('[data-dz-section="game"]');
    return { section, sky: section.locator('.dz-fair'), area: section.locator('.dz_game'), button: section.locator('.dz_app-game-start button') };
};
const told = (section) =>
    section.evaluate((one) => {
        const read = (name) => one.querySelector(`.dz_text-${name}`)?.textContent;
        const flying = one.querySelectorAll('[data-flying]').length;
        return { score: Number(read('score')), seconds: Number(read('seconds')), ask: read('ask'), result: read('result'), flying };
    });

// From here on every balloon is followed: how many there are at once, and whether one goes down or comes from nowhere.
const follow = (area) =>
    area.evaluate((one) => {
        const seen = (window.followed = { most: 0, balloons: 0, down: 0, shown: 0, scales: 1, scroll: 0 });
        const last = new Map();
        const from = scrollY;
        const look = () => {
            const flying = [...one.querySelectorAll('[data-flying]')];
            const { bottom } = one.getBoundingClientRect();
            seen.most = Math.max(seen.most, flying.length);
            for (const balloon of flying) {
                const { top } = balloon.getBoundingClientRect();
                if (!last.has(balloon)) {
                    seen.balloons += 1;
                    // One that was only noticed late has risen a little already: the quickest is over the edge after 90 milliseconds.
                    if (top < bottom && balloon.getAnimations()[0]?.currentTime < 80) seen.shown += 1;
                } else if (top > last.get(balloon) + 0.5) seen.down += 1;
                last.set(balloon, top);
            }
            seen.scales = Math.max(seen.scales, visualViewport.scale);
            seen.scroll = Math.max(seen.scroll, Math.abs(scrollY - from));
            if (one.isConnected && window.followed === seen) requestAnimationFrame(look);
        };
        look();
    });

// The middle of the highest balloon that shows and wasn't tapped yet, and how many there were so far.
const highest = (area, done) =>
    area.evaluate((one, keys) => {
        const { top, bottom } = one.getBoundingClientRect();
        const score = Number(document.querySelector('[data-dz-section="game"] .dz_text-score').textContent);
        const all = [...one.querySelectorAll('[data-flying]')]
            .filter(({ dataset }) => !keys.includes(dataset.flying))
            .map((balloon) => ({ key: balloon.dataset.flying, box: balloon.getBoundingClientRect() }))
            .map(({ key, box }) => ({ key, score, x: box.x + box.width / 2, y: box.y + box.height / 2 }))
            .filter(({ y }) => y > top + 25 && y < bottom - 12);
        return all.sort((a, b) => a.y - b.y)[0];
    }, done);

// Taps the button the moment it is back, as a finger that was after one more balloon. Whether it shows that it is off, and
// is still there then.
const pressTooEarly = (section) =>
    section.evaluate(
        (one) =>
            new Promise((resolve) => {
                const watch = new MutationObserver(() => {
                    const button = one.querySelector('.dz_app-game-start button');
                    if (!button) return;
                    watch.disconnect();
                    const isOff = button.getAttribute('aria-disabled') === 'true' && getComputedStyle(button).opacity === '0.4';
                    button.click();
                    setTimeout(() => resolve(isOff && button.isConnected), 100);
                });
                watch.observe(one, { childList: true, subtree: true });
                setTimeout(resolve, 30_000, false);
            }),
    );

module.exports = async function checkGame(page, say) {
    const { section, sky, area, button } = partsOf(page);
    const hasTouch = page.viewportSize().width < 700;
    const tap = ({ x, y }) => (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    const press = async () => {
        const box = await button.boundingBox();
        await tap({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    };
    await see(sky);
    await page.waitForTimeout(900);
    // A finger that comes here has moved the page. Without that, the first tap only ends what still glides from the train.
    const heading = await section.locator('h2').boundingBox();
    if (hasTouch) await tap({ x: heading.x + 20, y: heading.y + 10 });
    await page.waitForTimeout(400);
    const before = await told(section);
    say('before a game nothing flies', before.score === 0 && before.seconds === 20 && before.ask && !before.result && before.flying === 0, before);

    await press();
    const start = Date.now();
    await follow(area);
    say('its button starts one and is gone', (await button.count()) === 0);
    const early = pressTooEarly(section);
    const missed = [];
    const done = [];
    let half = {};
    while (done.length < TAPS && Date.now() - start < 19_000) {
        const balloon = await highest(area, done);
        if (!balloon) {
            await page.waitForTimeout(25);
            continue;
        }
        if (balloon.score !== done.length) missed.push({ taps: done.length, score: balloon.score });
        await tap(balloon);
        done.push(balloon.key);
        if (done.length === TAPS / 2) half = { ...(await told(section)), passed: (Date.now() - start) / 1000, stars: await page.locator('.dz_star').count() };
    }
    const { score: counted } = await told(section);
    say(`${TAPS} taps are ${TAPS} balloons`, counted === TAPS && missed.length === 0, { taps: done.length, counted, missed });
    say('the clock tells how long is left', Math.abs(20 - half.passed - half.seconds) <= 1.5, half);
    say('each throws stars', half.stars >= 9, half.stars);
    await button.waitFor({ timeout: 25_000 });
    const lasted = (Date.now() - start) / 1000;
    const { most, balloons, down, shown, scales, scroll } = await page.evaluate(() => window.followed);
    say('it lasts twenty seconds', lasted > 19.8 && lasted < 21.5, lasted);
    say('they come from under the edge, twelve at most, and only go up', most <= 12 && balloons >= TAPS && down === 0 && shown === 0, { most, balloons, down, shown });
    say('the page neither moves nor gets larger under the taps', scales === 1 && scroll === 0, { scales, scroll });
    const over = await told(section);
    const said = await area.locator('[role="status"]').textContent();
    say('the end says how many, and that it is a new record', over.result === `Σκάσατε ${TAPS} μπαλόνια! Νέο ρεκόρ!` && said === over.result && over.seconds === 0, { over, said });
    say('and throws stars', (await page.locator('.dz_star').count()) >= 30);
    say('a tap meant for one more balloon doesn’t start the next game, and the button shows it', await early);

    // By the keyboard, then with fingers, until it is out of sight
    await page.waitForTimeout(700);
    say('soon after it is on again', (await button.getAttribute('aria-disabled')) === 'false');
    await button.focus();
    await page.keyboard.press('Enter');
    await area.locator('[data-flying]').first().waitFor();
    await page.keyboard.press('Tab');
    const isOnBalloon = await page.evaluate(() => document.activeElement.dataset.flying !== undefined);
    await page.keyboard.press('Space');
    const byKey = await told(section);
    const stayed = await area.evaluate((one) => document.activeElement === one);
    say('Enter starts one, Space pops, and the focus stays in the game', isOnBalloon && byKey.score === 1 && stayed, { isOnBalloon, byKey, stayed });
    // Each balloon as it comes, still under the edge. A browser scrolls to what has the focus, and would push the score out.
    let pushed = 0;
    for (let count = 0; count < 5; count += 1) {
        await area.locator('[data-flying]').first().waitFor();
        await page.keyboard.press('Tab');
        await page.waitForTimeout(60);
        pushed = Math.max(pushed, await sky.evaluate((one) => one.scrollTop));
        await page.keyboard.press('Enter');
    }
    say('the sky stays where it is when the focus reaches a balloon under its edge', pushed === 0, pushed);
    if (hasTouch && page.context().browser().browserType().name() === 'chromium') await checkFingers(page, say);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(400);
    await see(sky);
    await page.waitForTimeout(600);
    const back = await told(section);
    say('out of sight it stops, and waits for the button', back.score === 0 && back.seconds === 20 && !back.result && back.flying === 0 && (await button.count()) === 1, back);
    await page.waitForFunction(() => !document.querySelector('.dz_star'), undefined, { timeout: 8_000 });
};

// Real fingers, which only Chromium takes from outside.
async function checkFingers(page, say) {
    const { section, area } = partsOf(page);
    const hand = await page.context().newCDPSession(page);
    const send = (type, ...points) => hand.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y }, id) => ({ x, y, id })) });
    const box = await area.boundingBox();
    const top = () => page.evaluate(() => scrollY);
    // Up from there. How far the page went with it
    const slide = async (from, far) => {
        const before = await top();
        await send('touchStart', from);
        for (let step = 1; step <= 10; step += 1) {
            await send('touchMove', { x: from.x, y: from.y - (step * far) / 10 });
            await page.waitForTimeout(16);
        }
        await send('touchEnd');
        await page.waitForTimeout(300);
        return (await top()) - before;
    };
    const balloon = await page.waitForFunction(() => {
        const { top: edge, bottom } = document.querySelector('.dz_game').getBoundingClientRect();
        const boxes = [...document.querySelectorAll('.dz_game [data-flying]')].map((one) => one.getBoundingClientRect());
        const shown = boxes.find(({ y, height }) => y > edge + 40 && y + height < bottom);
        return shown && { x: shown.x + shown.width / 2, y: shown.y + shown.height / 2 };
    });
    const { score: before } = await told(section);
    const slipped = await slide(await balloon.jsonValue(), 8);
    const { score: after } = await told(section);
    say('a tap that slips 8 px counts, and leaves the page where it is', slipped === 0 && after === before + 1, { slipped, before, after });
    const swiped = await slide({ x: box.x + 60, y: box.y + 300 }, 160);
    const isOn = (await area.getAttribute('data-playing')) === '';
    say('a finger scrolls the page from the sky, and the game goes on', swiped > 100 && isOn, { swiped, isOn });
    await see(area);
    await page.waitForTimeout(300);

    // Two that aren't behind one another
    const pair = await page.waitForFunction(() => {
        const one = document.querySelector('.dz_game');
        const { top: edge, bottom } = one.getBoundingClientRect();
        const boxes = [...one.querySelectorAll('[data-flying]')].map((balloon) => balloon.getBoundingClientRect());
        const middles = boxes.map(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 }));
        const shown = middles.filter(({ y }) => y > edge + 10 && y < bottom - 40);
        const isApart = ({ x, y }) => middles.every((other) => Math.hypot(x - other.x, y - other.y) > 110 || (x === other.x && y === other.y));
        const apart = shown.filter(isApart);
        return apart.length > 1 && apart.slice(0, 2);
    });
    const { score } = await told(section);
    await send('touchStart', ...(await pair.jsonValue()));
    await send('touchEnd');
    const now = await told(section);
    say('two fingers at once pop two', now.score === score + 2, { score, now });
}

// With movement off a balloon stands in its place for a while, and nothing else is different.
module.exports.atRest = async function atRest(page, say) {
    const { section, sky, area, button } = partsOf(page);
    await see(sky);
    await button.click();
    await area.locator('[data-flying]').first().waitFor();
    const stood = await area.evaluate(async (one) => {
        const balloon = one.querySelector('[data-flying]');
        const start = performance.now();
        const from = balloon.getBoundingClientRect();
        const edge = one.getBoundingClientRect();
        const isInside = from.top >= edge.top + 50 && from.bottom <= edge.bottom && from.left >= edge.left && from.right <= edge.right;
        let moved = 0;
        while (balloon.isConnected && performance.now() - start < 4_000) {
            moved = Math.max(moved, Math.abs(balloon.getBoundingClientRect().top - from.top));
            await new Promise(requestAnimationFrame);
        }
        return { isInside, moved, ms: performance.now() - start };
    });
    say('with movement off a balloon stands in its place for two seconds', stood.isInside && stood.moved === 0 && Math.abs(stood.ms - 2_000) < 250, stood);
    const { score } = await told(section);
    const balloon = await highest(area, []);
    await page.mouse.click(balloon.x, balloon.y);
    const still = await page.evaluate(() => document.getAnimations().length === 0 && !document.querySelector('.dz_star'));
    say('and a tap counts, without stars', still && (await told(section)).score === score + 1, still);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
};
