// His «Το πρόγραμμα»: a train that rolls in and is pulled along its rails, with a wagon for each part of the day.
const { words, PAINTED } = require('./shared.cjs');
const { figure } = require('./figures.cjs');

const css = `/* The schedule */
.train { --paint: url(img/w_train.webp); padding: 64px 0 0; }
/* His ends under the arrows. The calendar makes this one so much taller, and the paint stays as large and where it is
   without it. */
.train:has(.calendar) { --more: 198px; }
@media (min-width: 688px) { .train:has(.calendar) { --more: 136px; } }
.train::before { bottom: var(--more, 0px); }
/* The hills reach a little under the rails, however much stands below them. */
.line { position: relative; }
.line .land { bottom: -76px; opacity: 0.75; }
.rail { display: flex; align-items: flex-end; margin-top: 10px; padding: 6px max(20px, calc(50vw - 560px)) 0; overflow-x: auto; scroll-snap-type: x mandatory; }
.rail:focus-visible { outline: 4px solid #1d6f8f; outline-offset: -4px; }
.wagons { display: flex; flex: none; align-items: flex-end; }
/* A train shorter than its rails stands in the middle of them. */
.loco { margin-left: auto; }
.wagons { margin-right: auto; }

/* The locomotive and the wagons, each on two turning wheels */
.car { position: relative; flex: none; width: 264px; padding-bottom: 28px; scroll-snap-align: center; }
.coach { position: relative; z-index: 1; display: block; width: 100%; }
.loco .coach { scale: -1 1; }
.wheels img { position: absolute; z-index: 2; bottom: 8px; left: 34px; width: 56px; animation: spin 1.1s linear infinite reverse; }
.wheels img + img { right: 34px; left: auto; }
.wagon::before { content: ""; position: absolute; bottom: 56px; left: -16px; width: 32px; height: 9px; border-radius: 9px; background: #5f2a20; }
.smoke i { position: absolute; bottom: 190px; left: 88px; width: 26px; height: 26px; border-radius: 50%; background: #fff; animation: smoke 1.6s ease-out infinite; }
.smoke i:nth-child(2) { animation-delay: 0.55s; }
.smoke i:nth-child(3) { animation-delay: 1.1s; }
@keyframes smoke { from { translate: 0 0; scale: 0.4; opacity: 1; } to { translate: 70px -110px; scale: 2.3; opacity: 0; } }

/* Who rides in a wagon, and what it says. A longer text grows up, away from the animal. */
.wagon .figure { position: absolute; z-index: 0; bottom: 112px; left: 50%; translate: -50% 0; }
.plate { position: relative; min-height: 112px; margin: 0 8px 170px; padding: 12px 10px; line-height: 1.3; }
.plate::after { content: ""; position: absolute; bottom: -13px; left: 50%; border: 14px solid #0000; border-top-color: #fffdf7; border-bottom: 0; translate: -50% 0; }
.plate .day { font-weight: 600; }
.plate .hour { display: block; color: var(--red); font-size: 24px; font-weight: 800; }

/* All of it rolls in from the right, once. The row itself moves: it would follow wagons that move in it, to keep the one
   that stops in its middle there, and the train would stand still. */
.rail[data-seen] { animation: arrive 1.9s cubic-bezier(0.15, 0.75, 0.3, 1); }
@keyframes arrive { from { transform: translateX(110vw); } to { transform: none; } }

/* The rails on their sleepers, and the ground with the buttons. The next sheet's wet edge covers the last of it. */
.track {
    position: relative; margin-top: -8px; padding: 34px 12px 92px;
    background: repeating-linear-gradient(90deg, #a9774f 0 12px, #0000 12px 34px) 0 5px / auto 14px repeat-x, linear-gradient(#7a3326 6px, #0000 0), url(img/w_where.webp) center max(100%, 50% - var(--more, 0px) / 2) / cover;
}
.arrows [data-part="button"] { padding: 9.5px 24.5px; font-size: 24px; line-height: 29px; }
.arrows [data-part="button"]:active { padding-bottom: 5.5px; }
.calendar { margin-top: 26px; }
.calendar [data-part="button"] { padding: 13px 14px; font-size: 15px; }
.calendar [data-part="button"]:active { padding-bottom: 9px; }`;

const WHEELS = `<div class="wheels" data-decor><img src="img/wheel.webp"><img src="img/wheel.webp"></div>`;

const wagon = (number, animal, style) => `<div class="car wagon" data-item>
    <div class="plate paper">
        <p class="day" data-text="day"></p>
        <b class="hour" data-text="time"></b>
        <p data-text="title"></p>
        <div class="pill" data-app="session-reply"></div>
    </div>
    ${figure(animal, style, { waits: true })}
    <img class="coach" src="img/wag${number}.webp" data-decor>
    ${WHEELS}
</div>`;

const html = `<section data-section="schedule" data-burst="dust" class="sheet train">
    <h2 data-text="heading" data-appear="pop"></h2>
    <p class="hint" data-text="hint"></p>
    <div class="line">
        <img class="land" src="img/l_day.webp" data-decor>
        <div class="rail" data-scroll data-appear="arrive">
            <div class="car loco">
                <div class="smoke" data-decor><i></i><i></i><i></i></div>
                <img class="coach" src="img/loco.webp">
                ${WHEELS}
            </div>
            <div class="wagons" data-each="items">
${[
    wagon(0, 'tiger', 'width: 104px'),
    wagon(1, 'clown', 'width: 96px'),
    wagon(2, 'elephant', 'bottom: 84px; width: 142px'),
    wagon(3, 'lion', 'bottom: 78px; width: 134px'),
].join('\n')}
            </div>
        </div>
    </div>
    <div class="track">
        <div class="buttons arrows" data-app="scroll-buttons"></div>
        <div class="buttons calendar" data-app="calendar"></div>
    </div>
</section>`;

const texts = {
    schedule: {
        heading: words('Το πρόγραμμα', 'The schedule'),
        hint: words(
            'Τραβήξτε το τρενάκι για να δείτε τι έρχεται. Οι ώρες είναι ενδεικτικές.',
            'Pull the train to see what comes next. Times are approximate.',
        ),
    },
};

const pictures = {
    loco: words('Τρενάκι', 'Little train'),
    w_train: PAINTED,
    wag0: words('Κίτρινο βαγόνι', 'Yellow wagon'),
    wag1: words('Γαλάζιο βαγόνι', 'Blue wagon'),
    wag2: words('Πράσινο βαγόνι', 'Green wagon'),
    wag3: words('Ροζ βαγόνι', 'Pink wagon'),
    wheel: words('Ρόδα τρένου', 'Train wheel'),
};

module.exports = { css, html, texts, labels: {}, pictures };
