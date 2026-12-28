// The train's own checks, for check-page.cjs: how it comes in, what its animals, buttons and keys do, what a finger does on
// it, and where its calendars lead.
const TRICKS = { tiger: 'jump', clown: 'flip', elephant: 'jump', lion: 'toss' };
const CALENDARS = ['calendar.google.com', 'outlook.live.com', 'calendar.yahoo.com'];

module.exports = async function checkTrain(page, say) {
    const section = page.locator('[data-dz-section="schedule"]');
    const row = section.locator('.dz-rail');
    const [previous, next] = [0, 1].map((index) => section.locator('.dz-arrows button').nth(index));
    const pulled = () => row.evaluate((one) => Math.round(one.scrollLeft));
    const end = await row.evaluate((one) => one.scrollWidth - one.clientWidth);
    const settled = () => page.waitForTimeout(900);
    await row.evaluate((one) => one.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(2_200);

    // Its arrival again, stopped at its beginning and at its end
    const [from, to] = await row.evaluate((one) => {
        const left = () => Math.round(one.querySelector('.dz-loco').getBoundingClientRect().left);
        one.removeAttribute('data-seen');
        // Read, so that the page notices before the mark is back.
        left();
        one.dataset.seen = '';
        const [arrival] = one.getAnimations();
        arrival.pause();
        arrival.currentTime = 0;
        const start = left();
        arrival.finish();
        return [start, left()];
    });
    say('the train rolls in from beyond the right edge', from > page.viewportSize().width && to < 100, { from, to });
    const wheels = await section.evaluate((one) => one.getAnimations({ subtree: true }).filter(({ animationName }) => /spin/.test(animationName)).length);
    say('all ten wheels turn', wheels === 10, wheels);
    const paint = await section.evaluate((one) => {
        const end = one.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(one, '::before').bottom);
        return end - one.querySelector('.dz-rail').getBoundingClientRect().bottom;
    });
    say('the paint behind the train ends where the designer’s does, whatever the calendar adds', Math.abs(paint - 142) <= 1, paint);

    say('before the first wagon only “next” answers', (await previous.isDisabled()) && (await next.isEnabled()));
    await next.click();
    await settled();
    const one = await pulled();
    // A wagon is 264px: less where the row centres the first one, a little more where the browser stops at the second.
    say('“next” pulls the train about a wagon on', one >= 190 && one <= 300, one);
    const said = await section.getByRole('status').first().textContent();
    say('and what came into view is said', page.viewportSize().width > 900 ? /^23:00, Τούρτα/.test(said) : /^20:00, Το μυστήριο/.test(said), said);
    const opacity = await next.evaluate((it) => getComputedStyle(it).opacity);
    // On a wide screen the first pull brings the whole train in, and the button rests.
    say('and keeps the design’s look under the mouse', opacity === (one < end ? '1' : '0.4'), { opacity, one, end });
    await previous.click();
    await settled();
    say('“previous” pushes it back', (await pulled()) === 0, await pulled());

    await row.focus();
    const keys = [];
    for (const key of ['ArrowRight', 'End', 'ArrowLeft', 'Home']) {
        await page.keyboard.press(key);
        await settled();
        keys.push(await pulled());
    }
    say('the arrow keys, Home and End move it', keys[0] === one && keys[1] === end && keys[2] < end && keys[3] === 0, { keys, end });

    // A browser is content when a corner of a figure shows.
    const reached = [];
    for (const [key, count] of [['Tab', 4], ['Shift+Tab', 3]]) {
        if (key === 'Tab') await row.focus();
        for (let press = 0; press < count; press += 1) {
            await page.keyboard.press(key);
            await settled();
            reached.push(
                await page.evaluate(() => {
                    const { left, right } = document.activeElement.getBoundingClientRect();
                    return document.activeElement.closest('.dz-rail') !== null && left >= 0 && right <= innerWidth;
                }),
            );
        }
    }
    say('the keyboard always has all of an animal in view, there and back', reached.length === 7 && reached.every(Boolean), reached);
    await row.evaluate((it) => it.scrollTo({ left: 0, behavior: 'instant' }));

    for (const [animal, trick] of Object.entries(TRICKS)) {
        const figure = section.locator(`button.dz-${animal}`);
        await figure.evaluate((it) => it.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
        await page.waitForTimeout(600);
        await figure.click({ force: true });
        await page.waitForTimeout(120);
        const played = await figure.getAttribute('data-play');
        say(`the ${animal} in its wagon plays`, played === trick, played);
        await page.waitForFunction(() => !document.querySelector('[data-dz-section="schedule"] [data-play]'), undefined, { timeout: 8_000 });
    }
    await row.evaluate((it) => it.scrollTo({ left: it.scrollWidth, behavior: 'instant' }));
    await settled();
    say('after the last wagon only “previous” answers', (await previous.isEnabled()) && (await next.isDisabled()));

    // A button the browser itself turns off loses the focus, and in WebKit the next Tab then starts at the top of the page.
    const hasFocus = (button) => button.evaluate((it) => it === document.activeElement);
    for (const [name, button, stop] of [['previous', previous, 0], ['next', next, end]]) {
        await button.focus();
        for (let press = 0; press < 6; press += 1) {
            await page.keyboard.press('Enter');
            await settled();
        }
        const at = await pulled();
        say(`“${name}” keeps the keyboard’s focus at its end`, at === stop && (await button.isDisabled()) && (await hasFocus(button)), at);
    }

    const calendars = await section
        .locator('.dz-calendar a')
        .evaluateAll((all) => all.map(({ host, target, rel, href }) => ({ host, isApart: target === '_blank' && rel.includes('noopener'), href })));
    say(
        'three calendars open in a tab of their own, at the moment it is eight in the evening in Athens, and Apple’s is a button',
        JSON.stringify(calendars.map(({ host }) => host)) === JSON.stringify(CALENDARS) &&
            calendars.every(({ isApart, href }) => isApart && /20270509T170000Z|2027-05-09T17%3A00%3A00Z/.test(href)) &&
            (await section.getByRole('button', { name: 'Apple Calendar' }).count()) === 1,
        calendars,
    );
};

// Only Chromium can be given a finger from here.
module.exports.checkFinger = async function checkFinger(page, say) {
    const row = page.locator('[data-dz-section="schedule"] .dz-rail');
    await row.evaluate((one) => {
        one.scrollTo({ left: 0, behavior: 'instant' });
        one.scrollIntoView({ block: 'center', behavior: 'instant' });
        // At this angle a wheel's corners reach lowest: a row that can scroll down keeps the finger to itself then.
        for (const turning of one.getAnimations({ subtree: true }))
            if (/spin/.test(turning.animationName)) {
                turning.pause();
                turning.currentTime = 1_100 / 8;
            }
    });
    await page.waitForTimeout(900);
    const { y, height } = await row.boundingBox();
    const finger = await page.context().newCDPSession(page);
    const places = () => row.evaluate((one) => ({ train: Math.round(one.scrollLeft), page: Math.round(scrollY) }));
    const send = (type, x, top) =>
        finger.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(top) }] });
    const drag = async (byX, byY) => {
        const [x, top] = [300, y + height * 0.7];
        const before = await places();
        await send('touchStart', x, top);
        for (let step = 1; step <= 20; step += 1) {
            await send('touchMove', x + (byX * step) / 20, top + (byY * step) / 20);
            await page.waitForTimeout(16);
        }
        const after = await places();
        await send('touchEnd');
        await page.waitForTimeout(900);
        return { train: after.train - before.train, page: after.page - before.page };
    };
    const up = await drag(-10, -240);
    say('a finger that goes up on the train moves the page', up.page > 200 && up.train === 0, up);
    const down = await drag(10, 200);
    say('and one that goes down moves it back', down.page < -160 && down.train === 0, down);
    const left = await drag(-200, 6);
    say('the train follows a finger that goes along it', left.train > 170 && left.train <= 200 && left.page === 0, left);
};
