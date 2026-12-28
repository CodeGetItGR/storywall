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
    // Where the horses are at every frame: half a second before a tap, and until well after it. Another tap comes in between.
    const run = await merry.evaluate(async (one) => {
        const [view, herd] = ['.dz-window', '.dz-herd'].map((name) => one.querySelector(name));
        const [first, , third] = [...herd.children];
        const place = (each) => each.getBoundingClientRect();
        // What stands in the window after so much of the way is what stood there before.
        const lap = (third.offsetLeft - first.offsetLeft) / view.offsetWidth;
        const stars = () => document.querySelectorAll('.dz_star').length;
        const start = document.timeline.currentTime;
        const frames = [];
        const taps = [];
        for (let at = 0; at < 4_100; ) {
            await new Promise(requestAnimationFrame);
            at = document.timeline.currentTime - start;
            const [edge, { left }] = [place(view), place(herd)];
            // The horse in the middle, for how it hops
            const shown = [...herd.children].map(place).find((each) => each.right > edge.left + edge.width / 2);
            frames.push({ at, way: (edge.left - left) / view.offsetWidth, height: shown.top / shown.height });
            if (taps.length < 2 && at >= [500, 1_700][taps.length]) {
                const before = stars();
                one.click();
                taps.push({ at, stars: stars() - before, rocks: one.getAnimations().length > 0 });
            }
        }
        const steps = frames.slice(1).map((frame, index) => {
            const { at, way, height } = frames[index];
            const time = frame.at - at;
            const gone = (((frame.way - way) % lap) + lap) % lap;
            return { since: at - taps[0].at, time, gone, pace: gone / time, hop: Math.abs(frame.height - height) };
        });
        const during = (from, to, what) => {
            const some = steps.filter(({ since }) => since >= from && since < to);
            return some.reduce((sum, step) => sum + step[what], 0) / some.reduce((sum, { time }) => sum + time, 0);
        };
        const calm = during(-500, -20, 'gone');
        const hurries = steps.filter(({ pace }) => pace > calm * 2);
        const times = (value) => Number((value / calm).toFixed(2));
        return {
            taps: taps.map(({ stars: thrown, rocks }) => [thrown, rocks].join()),
            pace: [during(100, 1_200, 'gone'), during(1_300, 2_400, 'gone'), during(2_900, 3_500, 'gone')].map(times),
            most: times(Math.max(...steps.map(({ pace }) => pace))),
            from: Math.round(hurries[0].since),
            to: Math.round(hurries.at(-1).since + hurries.at(-1).time),
            hops: Number((during(800, 2_500, 'hop') / during(2_900, 3_500, 'hop')).toFixed(1)),
            mark: one.dataset.play,
        };
    });
    const isFourTimes = run.pace.slice(0, 2).every((pace) => pace > 3.8 && pace < 4.2);
    say('a tap makes the carousel go four times as fast at once, for 2.6 s', isFourTimes && run.from < 120 && Math.abs(run.to - 2_600) < 150, run);
    say('its horses hop faster too', run.hops > 1.8, run.hops);
    say('then it goes on as before, and no horse jumps', Math.abs(run.pace[2] - 1) < 0.1 && run.most < 5 && !run.mark, run);
    say('each tap throws stars and rocks it, and a second one makes it hurry no longer', run.taps.join(' ') === '26,true 26,true', run.taps);

    // Stopped at every part of both its movements.
    const fewest = await merry.evaluate((one) => {
        const herd = one.querySelector('.dz-herd');
        const view = one.querySelector('.dz-window').getBoundingClientRect();
        const movements = herd.getAnimations();
        const was = movements.map(({ currentTime }) => currentTime);
        const put = (movement, part) => (movement.currentTime = (movement.effect.getComputedTiming().duration * part) / 20.001);
        const shows = [];
        for (let step = 0; step <= 20; step += 1)
            for (let faster = 0; faster <= 20; faster += 1) {
                movements.forEach((movement, index) => put(movement, [step, faster][index]));
                const horses = [...herd.children].map((horse) => horse.getBoundingClientRect());
                shows.push(horses.filter(({ left, right }) => right > view.left + 1 && left < view.right - 1).length);
            }
        movements.forEach((movement, index) => (movement.currentTime = was[index]));
        return movements.length === 2 ? Math.min(...shows) : 0;
    });
    say('there is always a horse', fewest >= 1, fewest);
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
    const stars = await page.locator('.dz_star').count();
    say('a tap throws as many stars as his', stars === 34, stars);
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
    const isSaid = await section
        .getByRole('status')
        .filter({ hasText: 'Αντιγράφηκε ✓' })
        .waitFor({ state: 'attached', timeout: 1_400 })
        .then(() => true, () => false);
    // Its name stays, or a screen reader would say the new one too.
    const written = await section.getByRole('button', { name: 'Αντιγραφή', exact: true }).textContent();
    say('the button copies it and says so, once', isSaid && written === 'Αντιγράφηκε ✓', { isSaid, written });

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
