// The wishes' own checks, for check-page.cjs: the balloons, the form, and a wish that flies up from it to the front.
const see = (locator) => locator.evaluate((one) => one.scrollIntoView({ block: 'center', behavior: 'instant' }));

const partsOf = (page) => {
    const section = page.locator('[data-dz-section="wishes"]');
    return {
        section,
        row: section.locator('.dz-air'),
        first: section.locator('.dz-wish').first(),
        field: section.getByRole('textbox'),
        button: section.locator('form button'),
    };
};
// What each balloon says and which picture it is, from the front.
const balloons = (row) =>
    row
        .locator('.dz-wish')
        .evaluateAll((all) =>
            all.map((one) => ({ picture: one.querySelector('img').src.replace(/.*\/|\..*/g, ''), text: one.querySelector('p').textContent })),
        );
// How large the letters and the balloon behind them are.
const lettersOf = (row) =>
    row
        .locator('.dz-wish')
        .last()
        .evaluate((one) => ({ size: Number.parseFloat(getComputedStyle(one.querySelector('p')).fontSize), balloon: one.offsetWidth }));
const pictures = (all) => all.map(({ picture }) => picture).join();
const LONG = 'Να ζήσεις μικρέ μου, να σε χαίρονται οι γονείς σου. '.repeat(6).slice(0, 300).trim();
const NAMES = ['Ξάδερφος Άρης Παπαδόπουλος', 'Κωνσταντίνος Παπαδόπουλος', 'Αλεξάνδρα Παπαδημητρίου', 'Θείος Κώστας και θεία Ελένη'];

module.exports = async function checkWishes(page, say) {
    const { section, row, first, field, button } = partsOf(page);
    await see(row);
    await page.waitForTimeout(900);
    const before = await balloons(row);
    say('four wishes in his order and colours', pictures(before) === 'b2,b3,b4,b1', before);
    const isWide = page.viewportSize().width > 900;
    const lines = await row.locator('.dz-wish').evaluateAll((all) => new Set(all.map((one) => one.offsetTop)).size);
    say('in one row on a wide page, two and two on a phone', lines === (isWide ? 1 : 2), lines);
    const four = await lettersOf(row);

    const asked = [];
    const hear = (request) => asked.push(request.url());
    page.on('request', hear);
    await see(field);
    await button.click();
    const isInField = await field.evaluate((one) => one === document.activeElement);
    say('an empty wish isn’t sent, and the field gets the focus', isInField && (await row.locator('.dz-wish').count()) === 4);
    const ring = await field.evaluate((one) => [getComputedStyle(one).boxShadow, getComputedStyle(one).outlineColor]);
    say('the ring around the field is his blue one alone', ring[0].includes('rgb(29, 111, 143)') && ring[1] === 'rgba(0, 0, 0, 0)', ring);

    await field.fill(LONG);
    // In the page, as looking at it from here takes a while.
    const flight = await section.evaluate(async (one) => {
        const button = one.querySelector('form button');
        const start = performance.now();
        button.click();
        await new Promise((resolve) => setTimeout(resolve, 60));
        const balloon = one.querySelector('.dz-wish');
        const lift = balloon.getAnimations().find(({ animationName }) => /lift/.test(animationName));
        // Where it starts from, however late this is.
        const now = lift?.currentTime;
        if (lift) lift.currentTime = 0;
        const { top, width } = balloon.getBoundingClientRect();
        const seen = {
            isMarked: balloon.hasAttribute('data-new') && lift !== undefined,
            below: Math.round(top - one.querySelector('form').getBoundingClientRect().bottom),
            size: width / balloon.offsetWidth,
        };
        if (lift) lift.currentTime = now;
        let [stars, thrown] = [0, 0];
        while (balloon.hasAttribute('data-new') && performance.now() - start < 4_000) {
            await new Promise(requestAnimationFrame);
            stars = Math.max(stars, document.querySelectorAll('.dz_star').length);
            if (stars && !thrown) thrown = Math.round(performance.now() - start);
        }
        return { ...seen, took: Math.round(performance.now() - start), stars, thrown };
    });
    say('a wish starts small under the form', flight.isMarked && flight.below > 0 && flight.size < 0.5, flight);
    say('and is up in 1.7 seconds: the mark goes', flight.took > 1_600 && flight.took < 2_100, flight);
    say('its sixteen stars fly at 1.5 seconds, just before', flight.stars === 16 && flight.thrown >= 1_490 && flight.thrown < flight.took, flight);
    // So what is written breaks where it did. On a wide page all five fit, and his letters stay as they are.
    const five = await lettersOf(row);
    const isAsLarge = isWide ? five.size === 15 : Math.abs(five.size / five.balloon / (four.size / four.balloon) - 1) < 0.01;
    say('with a fifth the letters get as much smaller as the balloons', four.size === 15 && isAsLarge, { four, five });
    const after = await balloons(row);
    say('it stands in front, and the others keep their colours', pictures(after) === 'b0,b2,b3,b4,b1' && after[0].text === LONG, pictures(after));
    const place = await first.evaluate((one) => {
        const [box, text] = [one, one.querySelector('p')].map((each) => each.getBoundingClientRect());
        const { lineHeight } = getComputedStyle(one.querySelector('p'));
        const isInside = text.top > box.top && text.bottom < box.bottom - box.height * 0.15;
        return { shows: box.top > 0 && box.bottom < innerHeight && box.left >= 0, isInside, lines: Math.round((text.height - 3) / Number.parseFloat(lineHeight)) };
    });
    say('it is in view, a long wish cut at four lines', place.shows && place.isInside && place.lines === 4, place);
    const more = await row.evaluate((one) => [one.scrollWidth - one.clientWidth, one.scrollHeight - one.clientHeight]);
    say('a fifth goes on sideways where it doesn’t fit', (isWide ? more[0] <= 0 : more[0] > 100) && more[1] <= 0, more);
    say('the field is empty and the note is there', (await field.inputValue()) === '' && (await section.locator('.dz-write').getByRole('status').innerText()).trim() !== '');

    // With the note there. Where the row ends before the section, a wide window shows the balloon cut on its way up.
    const ends = await section.evaluate((one) => {
        const next = [...one.parentElement.children].slice([...one.parentElement.children].indexOf(one) + 1);
        const [rowEnd, end] = [one.querySelector('.dz-air'), one].map((each) => each.getBoundingClientRect().bottom + scrollY);
        next.forEach((each) => (each.style.display = 'none'));
        const page = document.documentElement.scrollHeight;
        next.forEach((each) => (each.style.display = ''));
        return { rowEnd, end, page };
    });
    say('it comes from behind the next section, and as the last one it makes the page no longer', ends.rowEnd > ends.end && ends.page <= ends.end + 1, ends);

    await field.fill('Χρόνια πολλά!');
    await button.click();
    await page.waitForFunction(() => !document.querySelector('.dz-wish[data-new]'), undefined, { timeout: 4_000 });
    const last = await balloons(row);
    say('a sixth comes in front and the oldest goes', pictures(last) === 'b1,b0,b2,b3,b4' && last[0].text === 'Χρόνια πολλά!', last);

    await field.fill('Μία');
    await button.evaluate((one) => one.click());
    await page.waitForTimeout(300);
    await field.fill('Δύο');
    await button.evaluate((one) => one.click());
    const rising = await row.evaluate(async (one) => {
        await new Promise((resolve) => setTimeout(resolve, 60));
        const isRising = (wish) => wish.getAnimations().some(({ animationName }) => /lift/.test(animationName));
        return [...one.querySelectorAll('.dz-wish')].map((wish) => wish.hasAttribute('data-new') && isRising(wish));
    });
    say('one sent before the last has arrived doesn’t stop that one', rising.join() === 'true,true,false,false,false', rising);
    await page.waitForFunction(() => !document.querySelector('.dz-wish[data-new]'), undefined, { timeout: 4_000 });
    page.off('request', hear);
    say('nothing was sent anywhere', asked.length === 0, asked);
    await page.waitForFunction(() => !document.querySelector('.dz_star'), undefined, { timeout: 8_000 });
};

// With movement off and a mouse, and while the host edits.
module.exports.atRest = async function atRest(page, say) {
    const { section, row, first, field, button } = partsOf(page);
    await field.fill('Hello');
    await button.click();
    const still = await page.evaluate(() => document.getAnimations().length === 0 && !document.querySelector('.dz_star, .dz-wish[data-new]'));
    const shows = await first.evaluate((one) => {
        const { top, bottom } = one.getBoundingClientRect();
        return top > 0 && bottom < innerHeight && getComputedStyle(one.firstElementChild).opacity === '1';
    });
    say('with movement off a wish is simply there', still && shows && (await balloons(row))[0].text === 'Hello', { still, shows });
    // The row reaches down behind its buttons too.
    const next = section.locator('.dz-arrows button').nth(1);
    const isWide = page.viewportSize().width > 900;
    if (!isWide) await next.click({ timeout: 4_000 }).catch(() => undefined);
    await page.waitForTimeout(300);
    const pulled = await row.evaluate((one) => one.scrollLeft);
    say('“next” brings the fifth wish, where it isn’t there already', isWide ? !(await next.count()) : pulled > 100, pulled);
    if (!isWide) await checkNames(page, say, row);
};
// Four lines and a whole name under them, on the smallest phone, where a fifth wish makes the balloons smaller still.
async function checkNames(page, say, row) {
    const { height, width } = page.viewportSize();
    await page.setViewportSize({ width: 360, height });
    await page.waitForTimeout(300);
    const wrong = await row.evaluate(
        (one, [text, names]) =>
            [...one.querySelectorAll('.dz-wish')].slice(1).flatMap((wish, index) => {
                const [said, name] = [wish.querySelector('p'), wish.querySelector('b')];
                const before = [said.textContent, name.textContent];
                [said.textContent, name.textContent] = [text, names[index]];
                const [box, top, end] = [wish, said, name].map((each) => each.getBoundingClientRect());
                const isInside = top.top > box.top + box.height * 0.08 && end.bottom < box.top + box.height * 0.83;
                // A word that breaks takes a third line, which is cut away.
                const isWhole = name.scrollHeight <= name.clientHeight + 1;
                [said.textContent, name.textContent] = before;
                return isInside && isWhole ? [] : [names[index]];
            }),
        [LONG, NAMES],
    );
    say('at 360 a long wish and a whole name stay inside the balloon', wrong.length === 0, wrong);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
}
module.exports.forHost = async function forHost(page, say) {
    const { row, field } = partsOf(page);
    say('a host sees the wishes and no form', (await balloons(row)).length === 4 && (await field.count()) === 0);
};
