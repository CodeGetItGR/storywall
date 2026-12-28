// His «Το άλμπουμ μου»: the photos pegged under the bunting, and a carousel whose horses ride by.
const { T, frames } = require('./moves.cjs');
const { words, PAINTED } = require('./shared.cjs');

// The horses stand so far apart, in hundredths of the carousel's window, and pass by one in three seconds. Every second
// one bobs with the same step, so a movement that goes on by two of them ends as it began.
const APART = 52.5;
const LAP = `${-2 * APART}%`;
// It goes round by two movements on top of each other, and with each of them a lap further on there is still a horse in the
// window.
const horses = [0, 1, 2, 3, 4, 5].map((index) => `<img src="img/horse.webp" style="left: ${8.5 + index * APART}%" data-decor>`);

const css = `/* The album */
.album { --paint: url(img/w_album.webp); padding-top: 150px; padding-bottom: 150px; }
.pegs { display: flex; gap: 18px; margin: 22px -20px 0; padding: 26px max(26px, calc(50vw - 430px)) 24px; overflow-x: auto; scroll-snap-type: x mandatory; }
/* A photo on white paper, with more of it under the photo, hanging from its peg */
.shot {
    position: relative; flex: none; width: 200px; padding: 12px 12px 48px; border-radius: 6px; background: #fff; box-shadow: 0 6px 0 #0000001a;
    scroll-snap-align: center; transform-origin: 50% -8px; animation: sway 1.9s ease-in-out infinite alternate;
}
.shot:nth-child(2n) { animation-delay: -1.2s; }
/* Fewer than fit hang in the middle. */
.shot:first-child { margin-left: auto; }
.shot:last-child { margin-right: auto; }
.shot::before { content: ""; position: absolute; z-index: 1; top: -18px; left: 50%; width: 14px; height: 36px; border-radius: 5px; background: #d9984f; translate: -50% 0; }
.shot .view { height: 190px; }
/* A finger needs no buttons. */
.album .arrows { display: none; }
@media (hover: hover) { .album .arrows { display: block; } }

.merry { --burst-count: 26; --burst-y: 40%; position: relative; display: block; width: min(82%, 340px); aspect-ratio: 1; margin: 26px auto 0; }
.merry > img { position: absolute; inset: 0; width: 100%; }
.window { position: absolute; inset: 38% 9% 13%; overflow: hidden; }
/* After a tap "hurry" adds three times the speed. Then it waits where it is, so the horses never jump back. */
.herd { position: absolute; inset: 0; animation: ride 6s linear infinite, hurry 2s linear infinite; animation-play-state: running, paused; }
.herd img { position: absolute; top: 12%; height: 84%; animation: bob 1.1s ease-in-out infinite alternate; }
.herd img:nth-child(2n) { animation-delay: -0.6s; }
.merry[data-play="faster"] { animation: wobble 0.7s; }
.merry[data-play="faster"] .herd { animation-play-state: running; }
/* They hop faster too, over the slow bobbing that goes on: ten times 0.26 s, and that is how long it hurries. */
.merry[data-play="faster"] .herd img { animation-name: bob, hop; animation-duration: 1.1s, 0.26s; animation-iteration-count: infinite, 10; }
.merry[data-play="faster"] .herd img:nth-child(2n) { animation-delay: -0.6s, 0s; }
@keyframes ride { to { transform: translateX(${LAP}); } }
@keyframes hurry { to { translate: ${LAP} 0; } }
@keyframes bob { from { translate: 0 -6%; } to { translate: 0 7%; } }
@keyframes hop { to { transform: translateY(-10%); } }
${frames('wobble', [T(), T(0, -2), T(0, 2), T(0, -2), T()])}`;

const html = `<section data-section="photos" data-burst="dust" class="sheet album">
    <div class="bunting" data-decor></div>
    <h2 data-text="heading" data-appear="pop"></h2>
    <div class="pegs" data-each="items" data-scroll>
        <div class="shot" data-item><div class="view" data-photo="photo"></div></div>
    </div>
    <div class="buttons arrows" data-app="scroll-buttons"></div>
    <button class="merry" data-on-tap="faster" data-burst="stars" data-label="carousel">
        <img src="img/carou.webp" data-decor>
        <span class="window"><span class="herd">${horses.join('')}</span></span>
    </button>
    <img class="land" src="img/l_rose.webp" data-decor>
</section>`;

const texts = { photos: { heading: words('Το άλμπουμ μου', 'My album') } };
const labels = { carousel: words('Καρουζέλ, γυρίζει πιο γρήγορα', 'Carousel, spins faster') };
const pictures = { carou: words('Καρουζέλ', 'Carousel'), w_album: PAINTED };

module.exports = { css, html, texts, labels, pictures };
