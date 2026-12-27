// His «Μια ευχή στον ουρανό»: every wish on a balloon, and one just sent flies up from the form to the front.
const { EASE_OUT, frames } = require('./moves.cjs');
const { words, PAINTED } = require('./shared.cjs');

const css = `/* The wishes */
.wishes { --paint: url(img/w_wish.webp); --heading: #7d1d42; }
.wishes .hint { color: #5c1f1c; font-weight: 600; }
/* Two next to each other on a phone and all of them on a wide page. A fifth without room goes on sideways: the others get
   a little smaller, so its edge shows. A row that scrolls cuts what leaves it, so it has room over it to float in, and
   reaches down behind the form for one that comes. */
.air {
    --behind: 26px;
    display: grid; grid-auto-columns: minmax(calc(50vw - 36px), 204.5px); justify-content: safe center; gap: 20px 14px;
    margin: -10px -20px calc(-1 * var(--behind)); padding: 36px max(20px, calc(50vw - 430px)) var(--behind); overflow-x: auto;
}
/* The hosts have no form. */
.air:has(~ .write) { --behind: 340px; }
/* The keyboard's focus: a frame around the balloons alone, not around the form in front of the rest of the row */
.air:focus-visible {
    --line: linear-gradient(var(--ink) 0 0) no-repeat;
    --under: calc(var(--behind) - 14px);
    outline: none; background: var(--line) 0 10px / 100% 3px, var(--line) 0 calc(100% - var(--under)) / 100% 3px,
        var(--line) 0 10px / 3px calc(100% - var(--under) - 10px), var(--line) 100% 10px / 3px calc(100% - var(--under) - 10px);
}
.wish:nth-child(2) { grid-area: 1 / 2; }
.wish:nth-child(3) { grid-area: 2 / 1; }
.wish:nth-child(4) { grid-area: 2 / 2; }
.wish:nth-child(5) { grid-area: 1 / 3; }
@media (min-width: 682px) {
    .air { grid-auto-flow: column; grid-auto-columns: minmax(150px, 204.5px); }
    .wish:nth-child(n) { grid-area: auto; }
}
/* As tall as its balloon in every browser: Safari would add to it for what is written on it. */
.wish { --late: 0s; position: relative; min-height: 0; aspect-ratio: 180 / 222; isolation: isolate; animation: float 1.9s ease-in-out var(--late) infinite alternate; }
.wish.late { --late: -1.1s; }
.wish[data-new] { animation: float 1.9s ease-in-out var(--late) infinite alternate, lift 1.7s; }
.said {
    display: grid; place-content: center; height: 100%; padding: 0 13% 17%; color: #fff; font-size: 15px; font-weight: 600; line-height: 1.3;
    text-shadow: 0 1px 3px #0007;
}
.said :is(p, b) { overflow-wrap: anywhere; }
.said img { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; }
/* What is cut away starts a little further out, past the letters' shadow. */
.said p { display: -webkit-box; margin: -3px -3px 0; padding: 3px 3px 0; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 4; }
.said b { margin-top: 4px; font-size: 14px; font-weight: 800; }
/* A finger needs no buttons. They stand on the rest of the row, like the form. */
.wishes .arrows { display: none; position: relative; }
@media (hover: hover) { .wishes .arrows { display: block; } }

.write { position: relative; max-width: 540px; margin: 26px auto 0; padding: 26px 22px; text-align: left; }
.write [data-part="label"] { font-weight: 800; }
.write [data-part="field"] { padding: 12px 14px; border: 3px solid #f1d9b0; border-radius: 18px; background: #fff; color: var(--ink); }
${frames('lift', ['translateY(760px) scale(0.4)', 'translateY(-6%) scale(1.06)', 'none'], EASE_OUT, [0, 0.8, 1])}`;

// The first is for the oldest wish. So his four have his colours, and the first one sent is red, as on his page.
const wish = (balloon, late = '') => `        <div class="wish${late}" data-item data-burst="stars">
            <div class="said" data-appear="pop">
                <img src="img/${balloon}.webp" data-decor>
                <p data-text="text"></p>
                <b data-text="author"></b>
            </div>
        </div>`;

const html = `<section data-section="wishes" class="sheet wishes">
    <h2 data-text="heading" data-appear="pop"></h2>
    <p class="hint" data-text="hint"></p>
    <div class="air" data-each="items" data-scroll>
${[wish('b1', ' late'), wish('b4'), wish('b3', ' late'), wish('b2'), wish('b0')].join('\n')}
    </div>
    <div class="buttons arrows" data-app="scroll-buttons"></div>
    <div class="write paper buttons" data-app="wish-form"></div>
    <div data-app="wish-links"></div>
</section>`;

const texts = {
    wishes: {
        heading: words('Μια ευχή στον ουρανό', 'A wish in the sky'),
        hint: words('Γράψτε μια ευχή και θα γίνει μπαλόνι.', 'Write a wish and it becomes a balloon.'),
    },
};
const pictures = { w_wish: PAINTED };

module.exports = { css, html, texts, labels: {}, pictures };
