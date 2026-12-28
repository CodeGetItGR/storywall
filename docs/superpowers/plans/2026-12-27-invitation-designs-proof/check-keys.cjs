// A guest who has only a keyboard, and one whose computer has its own few colours, for check-page.cjs. In English and with
// movement off: nothing glides, so each step is seen at once.
module.exports = async function checkKeys(page, say, name) {
    const lang = await page.locator('.dz_root').evaluate((one) => one.closest('[lang]').lang);
    say('a screen reader reads the page in its language', lang === 'en', lang);

    // From the curtain on, until the focus leaves the page
    const stops = [];
    for (let press = 0; press < 80; press += 1) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(80);
        const stop = await page.evaluate(() => {
            const here = document.activeElement;
            if (!here.closest('.dz_root')) return null;
            // An answer is a box around its little round button.
            const box = here.closest('[data-part="choice"]') ?? here;
            const { left, right, top, bottom } = box.getBoundingClientRect();
            const { outlineStyle, outlineWidth, outlineColor, boxShadow, backgroundImage } = getComputedStyle(box);
            const isLine = outlineStyle === 'solid' && Number.parseFloat(outlineWidth) >= 2 && outlineColor !== 'rgba(0, 0, 0, 0)';
            return {
                what: `${here.closest('[data-dz-section]').dataset.dzSection} ${here.className}`,
                name: here.getAttribute('aria-label') ?? here.labels?.[0]?.textContent ?? here.textContent,
                // The cover's figures and the rows reach over the edge by themselves.
                shows: left >= -8 && right <= innerWidth + 8 && bottom > 0 && top < innerHeight,
                // A field's is a shadow, and the wishes' row paints its own around the balloons.
                ring: isLine || boxShadow !== 'none' || (box.matches('.dz_scroll') && backgroundImage !== 'none'),
                top: top + scrollY,
            };
        });
        if (!stop) break;
        stops.push(stop);
    }
    const wrong = stops.filter(({ name: called, shows, ring }) => !called.trim() || !shows || !ring);
    // Safari's Tab leaves the links out.
    say('Tab goes through all of the page and out of it', stops.length > (name === 'webkit' ? 25 : 30) && stops.length < 80, stops.length);
    say('each thing it reaches has a name, is in view and has a ring', wrong.length === 0, wrong);
    const back = stops.filter(({ top }, index) => index > 0 && top < stops[index - 1].top - 60);
    say('in the order of the page', back.length === 0, back);

    if (name !== 'chromium') return;
    await page.emulateMedia({ forcedColors: 'active' });
    const bare = await page
        .locator('.dz_root [data-part="button"], .dz_root [data-part="field"], .dz_root [data-part="choice"]')
        .evaluateAll((all) => all.filter((one) => Number.parseFloat(getComputedStyle(one).borderTopWidth) < 2).map((one) => one.textContent));
    say('with the visitor’s own colours every button and field has an edge', bare.length === 0, bare);
};
