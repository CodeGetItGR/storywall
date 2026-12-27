// His first screen without its curtain: the ring under a turning sun, and the name on its paper card.
const { figure } = require('./figures.cjs');
const { T, frames } = require('./moves.cjs');
const { words, PAINTED, cloud } = require('./shared.cjs');

const css = `/* The cover */
.cover { --paint: url(img/w_top.webp); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-height: min(100svh, 900px); padding: 0 0 74px; }
.cover::before { inset: 0; -webkit-mask: none; mask: none; }
.cover .land { bottom: 21%; }
.sun { position: absolute; z-index: -1; top: 62px; right: -18px; width: min(38vw, 210px); aspect-ratio: 1; }
.sun img { position: absolute; }
.sun .rays { inset: 0; width: 100%; animation: spin 26s linear infinite; }
.sun .face { inset: 20%; width: 60%; animation: sway 1.6s ease-in-out infinite alternate; }
.balloon { position: absolute; z-index: -1; top: 96px; left: 5%; width: clamp(74px, 12vw, 130px); animation: fly 9s ease-in-out infinite alternate; }
.bunting {
    position: absolute; z-index: 6; inset: -6px -20px auto; height: 128px; background: url(img/flags.webp) top center / 860px auto repeat-x;
    pointer-events: none; transform-origin: 50% 0; animation: flutter 3s ease-in-out infinite alternate;
}

/* The tent, with the clown and the elephant in front of it */
.stage { position: relative; width: min(100%, 600px); aspect-ratio: 1 / 0.92; margin-top: 96px; }
.stage .figure { position: absolute; }
.stage .tent { top: 4%; left: 21%; width: 58%; }
.stage .clown { top: 41%; left: 1%; width: 32%; }
.stage .elephant { top: 34%; right: -1%; width: 41%; }

.ticket { position: relative; width: min(92%, 560px); margin-top: 6px; padding: 14px 6px 26px; }
.title { width: min(88%, 520px); margin: 8px auto 0; padding: 0.08em 0 0.22em; font-family: var(--title-font); font-size: clamp(44px, 14.3vw, 88px); font-weight: 800; line-height: 1.2; }
.title [data-letter] { display: inline-block; }
.title [data-letter]:nth-child(4n + 1) { color: #d0412d; }
.title [data-letter]:nth-child(4n + 2) { color: #e89129; }
.title [data-letter]:nth-child(4n + 3) { color: #3c91b2; }
.title [data-letter]:nth-child(4n) { color: #5ba056; }
/* The name waves when the tent is tapped, letter by letter. From the tenth on they go together: a long name would
   keep the tent waiting. */
.cover:has(.tent[data-play="jump"]) .title [data-letter] { animation: letter-hop 0.56s calc(0.2s + min(var(--i), 9) * 0.08s); }

.invite { padding: 6px 12px 0; font-size: 19px; }
.when { margin: 2px 0 0; padding: 0 12px; color: var(--red); font-size: 24px; font-weight: 800; line-height: 1.25; }
.when .date:has(+ .time)::after { content: ","; }
.when .time { display: inline-block; }
.reply { width: fit-content; margin: 16px auto 0; }
.reply:active { transform: translateY(4px); }
.reply [data-part="button"] { padding: 16px 28px; background: var(--red); box-shadow: 0 5px 0 var(--deep); font: 800 18px/22px var(--body-font); }
.reply [data-part="button"]:active { box-shadow: 0 1px 0 var(--deep); }

@keyframes fly { from { translate: 0 14px; rotate: -3deg; } to { translate: 34px -22px; rotate: 4deg; } }
@keyframes flutter { from { transform: skewX(-2deg); } to { transform: skewX(2deg); } }
${frames('letter-hop', [T(), T(-55, -8), T(8, 4, 1.12, 0.86), T()])}`;

const html = `<section data-section="cover" class="sheet cover">
    <div class="sun">
        <img class="rays" src="img/rays.webp" data-decor>
        <img class="face" src="img/sun.webp" data-decor>
    </div>
${cloud('cloud1', { top: 9, width: 190, seconds: 46, ahead: 16 })}
${cloud('cloud2', { top: 25, width: 140, seconds: 60, ahead: 41 })}
    <img class="land" src="img/l_day.webp" data-decor>
    <img class="balloon" src="img/aero.webp" data-decor>
    <div class="stage">
        ${['tent', 'clown', 'elephant'].map((name) => figure(name, '', { waits: true }).replaceAll('\n', '\n        ')).join('\n        ')}
    </div>
    <div class="ticket paper">
        <h1 class="title" data-text="title" data-letters data-fit></h1>
        <p class="invite" data-text="invite"></p>
        <p class="when" data-if="date"><span class="date" data-text="date"></span> <span class="time" data-text="time"></span></p>
        <div class="reply" data-app="rsvp-link"></div>
    </div>
    <div class="bunting" data-decor></div>
</section>`;

const texts = { cover: { invite: words('Σας προσκαλώ στη βάπτισή μου', 'You are invited to my baptism') } };

const pictures = {
    aero: words('Αερόστατο', 'Hot-air balloon'),
    cloud1: words('Σύννεφο', 'Cloud'),
    cloud2: words('Σύννεφο', 'Cloud'),
    flags: words('Σημαιάκια', 'Bunting'),
    l_day: words('Λόφοι με σκηνές τσίρκου', 'Hills with circus tents'),
    rays: words('Ακτίνες ήλιου', 'Sun rays'),
    sun: words('Ήλιος', 'Sun'),
    w_top: PAINTED,
};

module.exports = { css, html, texts, labels: {}, pictures };
