// His «Σας κρατάμε θέση;»: a night with string lights, where the lion is king, over the paper to reply on.
const { figure } = require('./figures.cjs');
const { words, PAINTED } = require('./shared.cjs');

// His stars stand somewhere else every time. These have a place each: every one a little lower and far from the last, three
// over the heading and none behind it.
const stars = Array.from({ length: 26 }, (_, index) => {
    const top = index < 3 ? 120 + index * 12 : 180 + index * 23;
    const [left, size, late] = [2 + ((index * 58.1) % 94), 8 + ((index * 37) % 11), (index * 0.77) % 2];
    return `<i style="top: ${top}px; left: ${left.toFixed(1)}%; width: ${size}px; height: ${size}px; animation-delay: -${late.toFixed(2)}s"></i>`;
});

const css = `/* The reply */
.night { --paint: linear-gradient(#0000 70%, #1f2658 96%), url(img/w_night.webp); --heading: #ffe08a; padding-top: 170px; padding-bottom: 360px; }
/* The app asks for more than he does, so the sheet is longer. Down to the paper its paint is as large as his, and from
   there it goes over into one as long as the sheet. */
.night::after {
    content: ""; position: absolute; z-index: -3; inset: -62px 0 auto; height: min(1250px, 100% + 62px);
    background: url(img/w_night.webp) center min(0px, 785px - 59.09vw) / max(100%, 1333px) auto;
    -webkit-mask: url(img/edge.webp) top center / max(100%, 900px) 90px no-repeat, linear-gradient(#000 800px, #0000) 0 89px / 100% calc(100% - 89px) no-repeat;
    mask: url(img/edge.webp) top center / max(100%, 900px) 90px no-repeat, linear-gradient(#000 800px, #0000) 0 89px / 100% calc(100% - 89px) no-repeat;
}
.night h2 { text-shadow: 0 2px 12px #1b2050, 0 0 4px #1b2050; }
/* However long the reply gets, the hills stay at the end. */
.night .land { bottom: 34px; }
.lights.bunting { top: 40px; background-image: url(img/lights.webp); }
.moon { position: absolute; z-index: -1; top: 250px; right: 5%; width: 92px; animation: sway 2.8s ease-in-out infinite alternate; }
.stars i {
    position: absolute; z-index: -1; background: #ffe9a8; animation: twinkle 1.3s ease-in-out infinite alternate;
    clip-path: polygon(50% 0, 63% 34%, 98% 35%, 70% 57%, 80% 91%, 50% 71%, 20% 91%, 30% 57%, 2% 35%, 37% 34%);
}
@keyframes twinkle { from { opacity: 0.25; scale: 0.7; } to { opacity: 1; scale: 1.1; } }
/* The paper covers the foot of the stand. */
.king { position: relative; width: min(72%, 300px); margin: 92px auto -8%; }
.reply { position: relative; z-index: 1; max-width: 540px; margin: 26px auto 0; padding: 26px 22px; border-top: 12px solid var(--red); background: #fffdf7; text-align: left; }

.reply [data-part="label"] { font-weight: 800; }
.reply [data-part="field"], .reply [data-part="choice"] { border: 3px solid #f1d9b0; border-radius: 18px; color: var(--ink); }
.reply [data-part="field"] { padding: 12px 14px; background: #fff; }
.reply [data-part="choice"] { background: none; }
.reply [data-part="field"]:focus-visible { box-shadow: 0 0 0 3px #fffdf7, 0 0 0 7px #1d6f8f; }
.reply [data-part="choice"][data-selected] { border-color: var(--red); background: var(--red); color: #fff; }
.reply [data-part="message"] { color: var(--red); font-weight: 700; }`;

const html = `<section data-section="rsvp" data-burst="dust" class="sheet night">
    <div class="bunting lights" data-decor></div>
    <div class="stars" data-decor>
        ${stars.join('\n        ')}
    </div>
    <img class="moon" src="img/moon.webp" data-decor>
    <h2 data-text="heading" data-appear="pop"></h2>
    <div class="king">
        ${figure('lion', 'width: 100%').replaceAll('\n', '\n        ')}
    </div>
    <div class="reply paper">
        <div class="buttons" data-app="rsvp"></div>
    </div>
    <img class="land" src="img/l_night.webp" data-decor>
</section>`;

const texts = { rsvp: { heading: words('Σας κρατάμε θέση;', 'Shall we save you a seat?') } };
const pictures = {
    l_night: words('Νυχτερινοί λόφοι με σκηνές', 'Hills with tents at night'),
    lights: words('Φωτάκια', 'String lights'),
    moon: words('Φεγγάρι', 'Moon'),
    w_night: PAINTED,
};

module.exports = { css, html, texts, labels: {}, pictures };
