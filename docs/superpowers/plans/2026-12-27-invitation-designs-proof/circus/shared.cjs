// What every section of the circus uses. A section's file gives { css, html, texts, labels, pictures }, and so do this
// file and figures.cjs, without html. Pictures are named without "img/" and ".webp".
const { EASE_OUT, frames } = require('./moves.cjs');

const words = (el, en) => ({ el, en });
const PAINTED = words('Ζωγραφισμένο φόντο', 'Painted background');

// A cloud that crosses the sky. seconds: how long it takes. ahead: how far it is on its way at the start.
const cloud = (file, { top, width, seconds, ahead }) =>
    `    <img class="cloud" src="img/${file}.webp" data-decor style="top: ${top}%; width: ${width}px; animation-duration: ${seconds}s; animation-delay: -${ahead}s">`;

const css = `:root { --ink: #4a2a22; --red: #c43a2c; --deep: #8f281d; --heading: #a32a2c; --burst-1: #d5432f; --burst-2: #f6ab3b; --burst-3: #3d93b5; --burst-4: #5fa65a; --burst-5: #c48ad6; }
body { background: #bfe4f1; color: var(--ink); font: 17px/1.55 var(--body-font); text-align: center; }
h2 { max-width: 14em; margin: 0 auto 8px; color: var(--heading); font-family: var(--title-font); font-size: clamp(34px, 8.4vw, 52px); font-weight: 800; line-height: 1.08; text-wrap: balance; }
.hint { max-width: 30em; margin: 0 auto; font-size: 18px; text-wrap: balance; }

/* A painted sheet over the one before it, with a wet edge. --paint is its own picture. */
.sheet { position: relative; padding: 64px 20px 110px; isolation: isolate; }
.sheet::before {
    content: ""; position: absolute; z-index: -3; inset: -62px 0 0;
    background: var(--paint) center / cover;
    -webkit-mask: url(img/edge.webp) top center / max(100%, 900px) 90px no-repeat, linear-gradient(#000 0 0) 0 89px / 100% 100% no-repeat;
    mask: url(img/edge.webp) top center / max(100%, 900px) 90px no-repeat, linear-gradient(#000 0 0) 0 89px / 100% 100% no-repeat;
}
.paper { border-radius: 44px 58px 40px 54px / 52px 42px 58px 44px; background: #fffdf7ea; box-shadow: inset 0 0 26px #e9b98a55, 0 0 0 1px #d9b58f40, 0 10px 26px #6a3a5a22; }

/* Hills along the bottom of a sheet, and clouds and a hot-air balloon over them. At rest a cloud stands a little in. */
.land { position: absolute; z-index: -2; bottom: 0; left: 50%; width: max(100%, 1120px); translate: -50% 0; }
.cloud { position: absolute; z-index: -1; left: 0; translate: 20vw 0; animation: drift linear infinite; }
.balloon { position: absolute; z-index: -1; width: clamp(74px, 12vw, 130px); animation: fly 9s ease-in-out infinite alternate; }

/* Little flags along the top of a sheet */
.bunting {
    position: absolute; z-index: -1; inset: 16px -20px auto; height: 128px; background: url(img/flags.webp) top center / 860px auto repeat-x;
    pointer-events: none; transform-origin: 50% 0; animation: flutter 3s ease-in-out infinite alternate;
}

/* His red button. It sinks when it is pressed: the app's part can't be moved, so what holds it is. */
.pill { width: fit-content; margin: 16px auto 0; }
.pill:active { transform: translateY(4px); }
:is(.pill, .buttons) [data-part="button"] { padding: 16px 28px; background: var(--red); box-shadow: 0 5px 0 var(--deep); font: 800 18px/22px var(--body-font); }
.pill [data-part="button"]:active { box-shadow: 0 1px 0 var(--deep); }
/* Of several in one part each sinks alone: its top goes down inside it, its shadow is painted on as its foot, and with 4px
   less padding below, its word goes down too. */
.buttons [data-part="button"]:active { border-top: 4px solid #0000; background-clip: padding-box; box-shadow: 0 4px 0 var(--red), 0 5px 0 var(--deep); }

[data-appear="pop"][data-seen] { animation: pop 0.62s; }

@keyframes nod { from { rotate: -7deg; } to { rotate: 7deg; } }
@keyframes sway { from { rotate: -4deg; } to { rotate: 4deg; } }
@keyframes flutter { from { transform: skewX(-2deg); } to { transform: skewX(2deg); } }
@keyframes breathe { from { scale: 1 1; } to { scale: 1.02 0.97; } }
@keyframes float { from { translate: 0 -10px; } to { translate: 0 12px; } }
@keyframes spin { to { rotate: 360deg; } }
@keyframes drift { from { translate: -30vw 0; } to { translate: 115vw 0; } }
@keyframes fly { from { translate: 0 14px; rotate: -3deg; } to { translate: 34px -22px; rotate: 4deg; } }
${frames('pop', ['scale(0.6) rotate(-5deg)', 'scale(1.08) rotate(2deg)', 'scale(1) rotate(0deg)'], EASE_OUT, [0, 0.6, 1])}`;

const pictures = {
    aero: words('Αερόστατο', 'Hot-air balloon'),
    edge: words('Άκρη νερομπογιάς', 'Watercolour edge'),
    flags: words('Σημαιάκια', 'Bunting'),
};

module.exports = { words, PAINTED, cloud, css, pictures };
