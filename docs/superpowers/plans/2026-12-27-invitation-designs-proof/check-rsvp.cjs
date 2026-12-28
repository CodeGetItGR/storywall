// The reply's own checks, for check-page.cjs: the cover's button that leads to it, the lion, the form and its thanks.
const see = (locator) => locator.evaluate((one) => one.scrollIntoView({ block: 'center', behavior: 'instant' }));

const partsOf = (page) => {
    const section = page.locator('[data-dz-section="rsvp"]');
    return {
        section,
        name: section.locator('[name="guestName"]'),
        phone: section.locator('[name="phone"]'),
        choices: section.locator('.rsvp-options [data-part="choice"]'),
        send: section.locator('form [data-part="button"]'),
        thanks: section.locator('.rsvp-thanks'),
    };
};
// The words that don't stand out 4.5 to 1 from the first colour behind them, and the lists whose arrow doesn't. An arrow has
// two colours, for one of them to show.
const tooFaint = (section) =>
    section.locator('.dz-reply').evaluate((paper) => {
        const numbers = (color) => color.match(/[\d.]+/g).map(Number);
        const light = (color) => {
            const [r, g, b] = numbers(color).map((one) => (one / 255 <= 0.04045 ? one / 255 / 12.92 : ((one / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const behind = (one) => {
            const color = getComputedStyle(one).backgroundColor;
            return (numbers(color)[3] ?? 1) === 0 ? behind(one.parentElement) : color;
        };
        const stands = (one, color) => {
            const [low, high] = [light(color), light(behind(one))].sort((a, b) => a - b);
            return (high + 0.05) / (low + 0.05);
        };
        const check = (one, color, says) => {
            const ratio = stands(one, color);
            return ratio >= 4.5 && !(numbers(color)[3] < 1) ? [] : [`${says} ${ratio.toFixed(2)} ${color}`];
        };
        // The words of an empty field are see-through
        const over = (one, { color, opacity }) => {
            const under = numbers(behind(one));
            return `rgb(${numbers(color).slice(0, 3).map((part, place) => part * opacity + under[place] * (1 - opacity)).join(', ')})`;
        };
        const arrow = (one) => {
            const { borderRightColor, boxShadow } = getComputedStyle(one.parentElement, '::after');
            const best = Math.max(...[borderRightColor, boxShadow.match(/rgba?\([^)]*\)/)?.[0] ?? borderRightColor].map((color) => stands(one, color)));
            return best >= 4.5 ? [] : [`${one.name}, arrow ${best.toFixed(2)}`];
        };
        const shown = [...paper.querySelectorAll('*')].filter((one) => one.checkVisibility() && !one.closest('[aria-hidden="true"], svg, option'));
        return shown.flatMap((one) => {
            const isField = one.matches('input:not([type="radio"]), select, textarea');
            const isText = isField || [...one.childNodes].some((node) => node.nodeType === 3 && node.data.trim());
            const own = isText ? check(one, getComputedStyle(one).color, one.name ?? one.textContent) : [];
            const empty = one.placeholder ? check(one, over(one, getComputedStyle(one, '::placeholder')), `${one.name}, empty`) : [];
            return [...own, ...empty, ...(one.matches('select') ? arrow(one) : [])];
        });
    });

// Sends the reply and looks at the lion at every frame, until well after it would have performed.
const sendAndWatch = ({ section }) =>
    section.evaluate(async (one) => {
        const [lion, hat] = ['.dz-lion', '.dz-lion .dz-hat'].map((name) => one.querySelector(name));
        const place = (each) => each.getBoundingClientRect();
        const seen = { starts: [], ends: [], stars: 0, highest: Infinity };
        let [thanked, played] = [null, false];
        one.querySelector('form [data-part="button"]').click();
        for (const start = performance.now(); performance.now() - start < 2_800; ) {
            await new Promise(requestAnimationFrame);
            if (thanked === null && one.querySelector('.rsvp-thanks')) thanked = performance.now();
            const since = Math.round(performance.now() - thanked);
            const plays = lion.dataset.play !== undefined;
            if (plays !== played) (plays ? seen.starts : seen.ends).push(since);
            if (plays) {
                seen.stars = Math.max(seen.stars, document.querySelectorAll('.dz_star').length);
                seen.highest = Math.min(seen.highest, place(lion).top, place(hat).top);
            }
            played = plays;
        }
        return { ...seen, lowest: place(lion).bottom, screen: innerHeight, thanked: thanked !== null };
    });
const isQuiet = ({ starts, stars, thanked }) => thanked && starts.length === 0 && stars === 0;

// A design may make the box and its fields dark, with white words.
const FRAME = '.dz_frame'.repeat(5);
const DARK = `${FRAME} [data-part="form"] { background: #24366b; color: #fff; }
${FRAME} :is([data-part="field"], [data-part="choice"]) { background: #1a2856; color: #fff; }
${FRAME} [data-part="choice"][data-selected] { background: #ffd257; color: #24366b; }
${FRAME} [data-part="message"] { color: inherit; }`;

module.exports = async function checkRsvp(page, say) {
    const { section, name, phone, choices, send, thanks } = partsOf(page);
    // The cover's button
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(400);
    await page.locator('[data-dz-section="cover"] a').first().click({ force: true });
    const top = () => section.evaluate((one) => Math.round(one.getBoundingClientRect().top));
    await page.waitForFunction(() => Math.abs(document.querySelector('[data-dz-section="rsvp"]').getBoundingClientRect().top) < 2, undefined, { timeout: 8_000 }).catch(() => undefined);
    const isThere = await section.evaluate((one) => one === document.activeElement);
    say('the cover’s button leads to the reply, and the focus with it', Math.abs(await top()) < 2 && isThere, [await top(), isThere]);
    const names = await section.evaluate((one) => [one.ariaLabel, one.querySelector('h2').textContent]);
    say('a screen reader says its heading, and not every word in it', Boolean(names[0]) && names[0] === names[1], names);
    await page.keyboard.press('Tab');
    say('the keyboard goes on from there', await section.evaluate((one) => one !== document.activeElement && one.contains(document.activeElement)));

    const paint = await section.evaluate((one) => {
        const { backgroundSize: size, height } = getComputedStyle(one, '::after');
        const paper = one.querySelector('.dz-reply').getBoundingClientRect().top - one.getBoundingClientRect().top;
        return { size, height: Number.parseFloat(height), paper };
    });
    say('down to the paper the night’s paint is as large as the designer’s', /^max\(100%, 1333px\)/.test(paint.size) && paint.height > paint.paper, paint);

    // The lion
    const lion = section.locator('button.dz-lion');
    await see(lion);
    await page.waitForFunction(() => !document.querySelector('[data-dz-section="rsvp"] [data-play], .dz_star'), undefined, { timeout: 12_000 });
    await lion.click({ force: true });
    await page.waitForTimeout(120);
    say('the lion tosses its hat', (await section.locator('.dz-lion[data-play]').count()) === 1);
    say('and throws stars', await page.waitForFunction(() => document.querySelector('.dz_star'), undefined, { timeout: 3_000 }).then(() => true, () => false));
    await page.waitForFunction(() => !document.querySelector('.dz_star'), undefined, { timeout: 12_000 });

    // The form
    const asked = [];
    const hear = (request) => asked.push(request.url());
    page.on('request', hear);
    const faint = await tooFaint(section);
    say('every word of the form stands out 4.5 to 1', faint.length === 0, faint);
    const small = await section.evaluate((one) =>
        [...one.querySelectorAll('.dz-reply :is(input:not([type="radio"]), select, textarea, button, [data-part="choice"])')]
            .filter((each) => each.checkVisibility() && !each.closest('[aria-hidden="true"]'))
            .map((each) => [each.name ?? each.textContent, each.offsetWidth, each.offsetHeight, getComputedStyle(each).touchAction])
            .filter(([, width, height]) => width < 44 || height < 44),
    );
    say('every field and answer is large enough for a finger', small.length === 0, small);
    const looks = () => choices.evaluateAll((all) => all.map((one) => [getComputedStyle(one).backgroundColor, getComputedStyle(one).color].join(' on ')));
    const chosen = 'rgb(196, 58, 44) on rgb(255, 255, 255)';
    const first = await looks();
    say('yes is chosen, red with white words, and no isn’t', first[0] === chosen && first[1] !== chosen, first);
    const counts = section.locator('.rsvp-counts');
    const before = await counts.isVisible();
    await choices.nth(1).click();
    const second = await looks();
    say('a tap on no turns them, and no longer asks how many', before && second[1] === chosen && second[0] === first[1] && !(await counts.isVisible()), second);
    await choices.nth(0).click();
    await see(send);
    await send.click();
    const inName = await name.evaluate((one) => one === document.activeElement);
    say('without a name it isn’t sent, and the name gets the focus', inName && (await thanks.count()) === 0);
    const ring = await name.evaluate((one) => [getComputedStyle(one).boxShadow, getComputedStyle(one).outlineColor]);
    say('the ring around it is his blue one alone', ring[0].includes('rgb(29, 111, 143)') && ring[1] === 'rgba(0, 0, 0, 0)', ring);
    await name.fill('Μαρία');
    await phone.fill('12');
    await send.click();
    const wrong = section.getByRole('status');
    const says = await wrong.evaluate((one) => ({ text: one.textContent.trim(), color: getComputedStyle(one).color }));
    const faintNow = await tooFaint(section);
    say('what is wrong is said in red', says.text !== '' && says.color === 'rgb(196, 58, 44)' && faintNow.length === 0, [says, faintNow]);
    const dark = await page.addStyleTag({ content: DARK });
    await name.fill('');
    const faintOnDark = await tooFaint(section);
    say('on a dark box in a design’s white words all of it can be read', faintOnDark.length === 0, faintOnDark);
    await dark.evaluate((one) => one.remove());
    await name.fill('Μαρία');

    // Where the night ends, however tall the form is
    const ends = () => section.evaluate((one) => Math.round(one.getBoundingClientRect().bottom - one.querySelector('.dz-land').getBoundingClientRect().bottom));
    const clear = () => section.evaluate((one) => Math.round(one.getBoundingClientRect().bottom - one.querySelector('.dz-reply').getBoundingClientRect().bottom));
    const tall = [await ends(), await clear()];
    await phone.fill('6900000000');
    const show = await sendAndWatch({ section });
    const isOnTime = show.starts.length === 1 && show.starts[0] >= 470 && show.starts[0] < 800;
    say('half a second after a yes the lion tosses its hat once more, with stars', isOnTime && show.stars === 20 && show.ends.length === 1, show);
    say('and is seen whole all the while, wherever its hat flies', show.highest >= 0 && show.lowest <= show.screen, show);
    const seen = await thanks.evaluate((one) => {
        const { top: from, bottom } = one.getBoundingClientRect();
        return { isInView: from >= 0 && bottom <= innerHeight, hasFocus: one === document.activeElement };
    });
    say('a reply is thanked for, in view and with the focus', seen.isInView && seen.hasFocus, seen);
    const hat = await lion.evaluate((one) => Math.round(one.getBoundingClientRect().top));
    say('the lion over the thanks is seen whole, hat and all', hat >= 0, hat);
    say('the thanks stand out too', (await tooFaint(section)).length === 0, await tooFaint(section));
    const short = [await ends(), await clear()];
    say('the hills stay at the end', tall.join() === short.join() && tall[0] === 34 && tall[1] === 360, [tall, short]);
    page.off('request', hear);
    say('no reply was sent anywhere', asked.length === 0, asked);
    await page.waitForFunction(() => !document.querySelector('.dz_star'), undefined, { timeout: 8_000 });
};

// On a page of its own, since a guest replies once.
module.exports.afterNo = async function afterNo(page, say) {
    const { section, name, phone, choices } = partsOf(page);
    await see(section.locator('button.dz-lion'));
    await page.waitForSelector('[data-dz-section="rsvp"] .dz-lion[data-play]');
    await page.waitForFunction(() => !document.querySelector('[data-dz-section="rsvp"] [data-play], .dz_star'), undefined, { timeout: 12_000 });
    await choices.nth(1).click();
    await name.fill('Μαρία');
    await phone.fill('6900000000');
    const show = await sendAndWatch({ section });
    say('after a no the lion sits still', isQuiet(show), show);
};

// With movement off, in English and on the smallest phone.
module.exports.atRest = async function atRest(page, say) {
    const { section, name, phone, send, thanks } = partsOf(page);
    const { height, width } = page.viewportSize();
    if (width < 700) await page.setViewportSize({ width: 360, height });
    await page.waitForTimeout(200);
    const out = await section.locator('.dz-reply').evaluate((paper) => {
        const edge = paper.getBoundingClientRect();
        return [...paper.querySelectorAll('*')]
            .filter((one) => one.checkVisibility() && !one.closest('[aria-hidden="true"], svg'))
            .filter((one) => one.getBoundingClientRect().right > edge.right - 8 || one.scrollWidth > one.clientWidth + 1)
            .filter((one) => getComputedStyle(one).display !== 'inline')
            .map((one) => one.className || one.tagName);
    });
    say('at 360 everything fits on the paper', out.length === 0, out);
    await name.fill('Maria');
    await phone.fill('6900000000');
    // WebKit fills a field that is off screen, and only a guest who still is at the reply is taken to its thanks.
    await see(send);
    const show = await sendAndWatch({ section });
    say('with movement off the lion sits still after a yes', isQuiet(show), show);
    const seen = await thanks.evaluate((one) => one === document.activeElement && one.getBoundingClientRect().top >= 0 && one.getBoundingClientRect().bottom <= innerHeight);
    say('with movement off the thanks are simply there', seen && (await page.evaluate(() => document.getAnimations().length)) === 0);
    if (width < 700) await page.setViewportSize({ width, height });
};
module.exports.forHost = async function forHost(page, say) {
    const { section, name, phone } = partsOf(page);
    say('a host sees the reply as a guest does', (await section.isVisible()) && (await name.isVisible()));
    await name.fill('Μαρία');
    await phone.fill('6900000000');
    const show = await sendAndWatch({ section });
    say('and the lion sits still while a host tries it', isQuiet(show), show);
};
