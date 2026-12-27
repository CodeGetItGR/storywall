// The album's and the gift's own checks, for check-page.cjs: the photos on their pegs, the carousel, and the box that opens.
const see = (locator) => locator.evaluate((one) => one.scrollIntoView({ block: 'center', behavior: 'instant' }));

module.exports = async function checkAlbum(page, say) {
    const section = page.locator('[data-dz-section="photos"]');
    const row = section.locator('.dz-pegs');
    await see(row);
    await page.waitForTimeout(900);
    const photos = await row.locator('img.dz_photo').evaluateAll((all) => all.map((one) => [one.naturalWidth, one.offsetWidth, one.offsetHeight, one.alt].join()));
    const sizes = photos.map((one) => one.split(',').slice(0, 3).join());
    say('four photos fill their places, each with its own words', new Set(photos).size === 4 && sizes.every((one) => one === '600,176,190'), photos);

    // With a mouse there are buttons while some photo doesn't show. A finger pulls.
    const { more, hasMouse } = await row.evaluate((one) => ({ more: one.scrollWidth - one.clientWidth, hasMouse: matchMedia('(hover: hover)').matches }));
    const buttons = section.locator('.dz-arrows button:visible');
    const count = await buttons.count();
    const isWide = page.viewportSize().width > 900;
    say('the photos are pulled sideways where they don’t fit', isWide ? more <= 1 : more > 200, more);
    say('buttons for a mouse, and only where there is more', count === (hasMouse && !isWide ? 2 : 0), { count, hasMouse });
    if (count) {
        await buttons.nth(1).click();
        await page.waitForTimeout(900);
        const pulled = await row.evaluate((one) => one.scrollLeft);
        say('“next” brings the next photo to the middle', Math.abs(pulled - 184) < 40, pulled);
    }

    const merry = section.locator('button.dz-merry');
    await see(merry);
    await page.waitForTimeout(600);
    // How far the horses go in a quarter of a second, before the tap and after it.
    const speed = () =>
        merry.evaluate(async (one) => {
            const left = () => one.querySelector('.dz-herd').getBoundingClientRect().left / one.offsetWidth;
            const [from, start] = [left(), performance.now()];
            await new Promise((done) => setTimeout(done, 250));
            return (from - left()) / (performance.now() - start);
        });
    const calm = await speed();
    await merry.click({ force: true });
    const [played, stars] = [await merry.getAttribute('data-play'), await page.locator('.dz_star').count()];
    const fast = await speed();
    say('the carousel hurries and throws stars', played === 'faster' && stars > 0 && fast > calm * 3.5 && fast < calm * 7, { played, stars, calm, fast });

    // Stopped at every part of its way, at both speeds.
    const ride = await merry.evaluate((one) => {
        const herd = one.querySelector('.dz-herd');
        const [first, , third] = [...herd.children];
        const view = one.querySelector('.dz-window').getBoundingClientRect();
        const lefts = () => [...herd.children].map((horse) => horse.getBoundingClientRect());
        const movements = herd.getAnimations();
        const hurry = movements.find(({ animationName }) => /hurry/.test(animationName));
        movements.forEach((movement) => movement.pause());
        for (const movement of one.getAnimations()) movement.cancel();
        const shows = [];
        for (let step = 0; step <= 20; step += 1)
            for (let faster = 0; faster <= 20; faster += 1) {
                for (const movement of movements)
                    movement.currentTime = (movement.effect.getComputedTiming().duration * (movement === hurry ? faster : step)) / 20.001;
                shows.push(lefts().filter(({ left, right }) => right > view.left + 1 && left < view.right - 1).length);
            }
        for (const movement of movements) movement.currentTime = 0;
        const [from, apart] = [first.getBoundingClientRect().left, third.getBoundingClientRect().left - first.getBoundingClientRect().left];
        hurry.currentTime = hurry.effect.getComputedTiming().duration * 0.99999;
        const gone = from - first.getBoundingClientRect().left;
        movements.forEach((movement) => movement.play());
        hurry.finish();
        return { fewest: Math.min(...shows), jump: Math.abs(gone - apart) };
    });
    say('there is always a horse, and none jumps when it slows down', ride.fewest >= 1 && ride.jump < 0.5, ride);
    await page.waitForFunction(() => !document.querySelector('.dz-merry[data-play], .dz_star'), undefined, { timeout: 8_000 });
};

module.exports.checkGift = async function checkGift(page, say) {
    const section = page.locator('[data-dz-section="gift"]');
    const [box, inside] = [section.locator('button.dz-present'), section.locator('.dz-inside')];
    const moves = () => box.evaluate((one) => one.getAnimations().map(({ animationName }) => animationName).filter(Boolean));
    const top = () => box.locator('.dz-lid').evaluate((one) => Math.round(one.getBoundingClientRect().top));
    const height = () => section.evaluate((one) => one.offsetHeight);
    const isOpen = async () => (await inside.isVisible()) && (await box.getAttribute('aria-expanded')) === 'true';
    await see(box);
    await page.waitForTimeout(700);
    const closed = { height: await height(), lid: await top() };
    say('the gift is closed and shakes', !(await isOpen()) && (await moves()).length === 1, await moves());
    const leads = await inside.evaluate((one) => one.id === document.querySelector('.dz-present').getAttribute('aria-controls'));
    say('its button says what it opens', leads && (await box.getAttribute('aria-expanded')) === 'false');

    await box.click({ force: true });
    say('a tap throws stars', (await page.locator('.dz_star').count()) > 0);
    await page.waitForTimeout(900);
    const lifted = closed.lid - (await top());
    say('and opens it: the lid flies off and it shakes no more', (await isOpen()) && lifted > 20 && (await moves()).length === 0, lifted);
    say('what was in it takes its place under it', (await height()) > closed.height + 100, await height());

    const account = await section.locator('.dz_iban').evaluate((one) => {
        const [line, paper] = [one.firstElementChild.getBoundingClientRect(), one.closest('.dz-inside').getBoundingClientRect()];
        const { fontSize, lineHeight } = getComputedStyle(one.firstElementChild);
        const isInside = line.left > paper.left + 10 && line.right < paper.right - 10;
        return { isInside, isOneLine: line.height < Number.parseFloat(lineHeight) * 1.5, size: Number.parseFloat(fontSize), text: one.textContent };
    });
    const isRight = account.isInside && account.isOneLine && account.size >= 14 && /^GR[0 ]+$/.test(account.text);
    say('the account’s number stands on one line, inside, all zeros', isRight, account);
    if (page.context().browser().browserType().name() === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await section.getByRole('button', { name: 'Αντιγραφή', exact: true }).click();
    const said = await section
        .getByRole('button', { name: 'Αντιγράφηκε ✓' })
        .waitFor({ timeout: 1_400 })
        .then(() => true, () => false);
    say('the button copies it and says so', said);

    await page.waitForFunction(() => !document.querySelector('.dz_star'), undefined, { timeout: 8_000 });
    await box.click({ force: true });
    await page.waitForTimeout(900);
    const isAsBefore = !(await isOpen()) && (await height()) === closed.height;
    say('a second tap closes it, without stars', isAsBefore && (await page.locator('.dz_star').count()) === 0);
    await box.focus();
    await page.keyboard.press('Enter');
    const byEnter = await isOpen();
    await page.keyboard.press('Space');
    say('so do Enter and Space', byEnter && !(await isOpen()), byEnter);
};

// With movement off, and while the host edits.
module.exports.checkGiftAtRest = async function checkGiftAtRest(page, say) {
    const box = page.locator('button.dz-present');
    const inside = page.locator('.dz-inside');
    await see(box);
    const wasClosed = !(await inside.isVisible());
    await box.click();
    const still = await page.evaluate(() => document.getAnimations().length === 0 && !document.querySelector('.dz_star'));
    say('with movement off the gift opens at once', wasClosed && still && (await inside.isVisible()), { wasClosed, still });
    await box.click();
};
module.exports.checkGiftForHost = async function checkGiftForHost(page, say) {
    const box = page.locator('button.dz-present');
    const inside = page.locator('.dz-inside');
    await see(box);
    const look = () => inside.evaluate((one) => [getComputedStyle(one).transform, one.getAnimations().length, one.offsetHeight > 0].join());
    const first = await look();
    await box.click();
    say('for a host the gift is open, and a tap leaves it', first === 'none,0,true' && (await look()) === first, first);
};
