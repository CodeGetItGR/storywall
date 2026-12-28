// His «Για το δώρο μου»: a box that shakes until it is opened, and what was in it.
const { frames } = require('./moves.cjs');
const { words, PAINTED } = require('./shared.cjs');

const css = `/* The gift */
.present-sheet { --paint: url(img/w_gift.webp); padding-top: 150px; padding-bottom: 120px; }
.present { --burst-count: 34; position: relative; display: block; width: min(66%, 270px); aspect-ratio: 1; margin: 70px auto 0; }
.present:not([data-open]) { animation: shake 2.4s infinite; }
.present img { position: absolute; bottom: 0; left: 0; width: 100%; }
.present .lid { top: 0; bottom: auto; transition: transform 0.7s cubic-bezier(0.3, 1.6, 0.5, 1); transform-origin: 90% 90%; }
.present[data-open] .lid { transform: translate(14%, -22%) rotate(24deg); }
.inside { max-width: 460px; margin: 20px auto 0; padding: 22px; }
.inside[data-open] { animation: out 0.6s; }
@keyframes shake { 0%, 70%, 100% { rotate: 0deg; } 76%, 88% { rotate: -4deg; } 82%, 94% { rotate: 4deg; } }
${frames('out', ['translateY(-60px) scale(0.3)', 'scale(1.05)', 'none'])}`;

const html = `<section data-section="gift" data-burst="dust" class="sheet present-sheet">
    <div class="bunting" data-decor></div>
    <h2 data-text="heading" data-appear="pop"></h2>
    <p class="hint" data-text="hint"></p>
    <button class="present" data-box data-burst="stars" data-label="gift">
        <img src="img/gift.webp" data-decor>
        <img class="lid" src="img/lid.webp" data-decor>
    </button>
    <div class="inside paper" data-box-inside>
        <div class="buttons" data-app="gift-details"></div>
    </div>
</section>`;

const texts = {
    gift: { heading: words('Για το δώρο μου', 'For my gift'), hint: words('Πατήστε το κουτί για να ανοίξει.', 'Tap the box to open it.') },
};
const labels = { gift: words('Άνοιγμα δώρου', 'Open the gift') };
const pictures = { gift: words('Κουτί δώρου', 'Gift box'), lid: words('Καπάκι με φιόγκο', 'Lid with a bow'), w_gift: PAINTED };

module.exports = { css, html, texts, labels, pictures };
