// His poem on a white cloud, and the clown who hangs from three balloons under it.
const { figure } = require('./figures.cjs');
const { words, PAINTED, cloud } = require('./shared.cjs');

const css = `/* The poem */
.poem { --paint: url(img/w_poem.webp); padding: 84px 20px 120px; }
.puff { position: relative; max-width: 520px; margin: auto; padding: 38px 16px 34px; border-radius: 46px; background: #fff; }
.puff::before, .puff::after { content: ""; position: absolute; z-index: -1; border-radius: 50%; background: #fff; }
.puff::before { top: -46px; left: 8%; width: 46%; aspect-ratio: 1.3; }
.puff::after { top: -30px; right: 10%; width: 38%; aspect-ratio: 1.4; }
.puff p { font-size: clamp(20px, 5.5vw, 27px); font-weight: 600; line-height: 1.6; }
.hanging { position: relative; width: 132px; margin: 34px auto 0; padding-top: 150px; animation: float 2.1s ease-in-out infinite alternate; }
.hanging > img { position: absolute; top: 0; width: 76px; }
.hanging > .left { top: 14px; left: 0; rotate: -14deg; }
.hanging > .right { top: 14px; right: 0; rotate: 14deg; }
.hanging > .middle { left: 28px; }
.strings { position: absolute; top: 96px; left: 0; width: 100%; height: 150px; overflow: visible; }`;

const html = `<section data-section="invitation" data-burst="dust" class="sheet poem">
${cloud('cloud2', { top: 64, width: 150, seconds: 46, ahead: 8 })}
${cloud('cloud1', { top: 82, width: 210, seconds: 70, ahead: 50 })}
    <div class="puff" data-if="text" data-appear="pop"><p data-text="text"></p></div>
    <div class="hanging">
        <img class="left" src="img/b2.webp" data-decor>
        <img class="right" src="img/b1.webp" data-decor>
        <img class="middle" src="img/b0.webp" data-decor>
        <svg class="strings" viewBox="0 0 132 150" data-decor><path d="M38 12Q60 90 124 128M66 0Q84 80 124 128M96 12Q106 80 124 128" fill="none" stroke="#7a4a36" stroke-width="2"></path></svg>
        ${figure('clown', 'width: 100%').replaceAll('\n', '\n        ')}
    </div>
</section>`;

const pictures = {
    b0: words('Κόκκινο μπαλόνι', 'Red balloon'),
    b1: words('Πορτοκαλί μπαλόνι', 'Orange balloon'),
    b2: words('Μπλε μπαλόνι', 'Blue balloon'),
    w_poem: PAINTED,
};

module.exports = { css, html, texts: {}, labels: {}, pictures };
