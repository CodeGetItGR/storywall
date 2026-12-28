// His «Ο θίασός μας»: the parents and the godparents, each with an animal of their own.
const { figure } = require('./figures.cjs');
const { words, PAINTED } = require('./shared.cjs');

const css = `/* The parents and the godparents */
.troupe { --paint: url(img/w_who.webp); }
/* On a phone his four stand in one tall sheet. The paint stays that large: its top behind the parents, its bottom
   behind the godparents. */
@media (max-width: 661px) {
    .troupe::before { background-size: auto max(100%, 878px); background-position: center top; }
    .sponsors::before { background-position: center bottom; }
}
.troupe .hint { color: #5c1f1c; font-weight: 600; }
.cast { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 18px 14px; max-width: 480px; margin: 30px auto 0; }
/* On a wide screen his four stand in one row: two here are as wide as two of those. */
@media (min-width: 662px) { .cast:has(> :nth-child(2):last-child) { max-width: min(463px, 50% - 7px); } }
.card { margin-top: 34px; padding: 0 8px 16px; line-height: 1.3; }
.ring {
    position: relative; display: flex; align-items: flex-end; justify-content: center; height: 170px; margin: -34px 0 10px;
    background: radial-gradient(circle at 50% 104px, #0000 50px, #0001 63px, #0000 66px), radial-gradient(circle at 42% 92px, #fff9, #0000 46px), radial-gradient(circle at 50% 104px, var(--ring) 62px, #0000 65px);
}
.name { display: block; color: var(--red); font-size: 22px; font-weight: 800; }`;

const card = (color, width, name, label = '') => `        <div class="card paper" data-item data-appear="pop">
            <div class="ring" style="--ring: ${color}">
                ${figure(name, `width: ${width}px`).replaceAll('\n', '\n                ')}
            </div>
            <b class="name" data-text="name"></b>${label}
        </div>`;
const LABEL = '\n            <span data-text="label"></span>';

const html = `<section data-section="parents" data-burst="dust" class="sheet troupe">
    <h2 data-text="heading" data-appear="pop"></h2>
    <p class="hint" data-text="hint"></p>
    <div class="cast" data-each="people">
${card('#ffd98a', 86, 'tiger', LABEL)}
${card('#bfe4f1', 102, 'horse', LABEL)}
    </div>
</section>

<section data-section="godparents" data-burst="dust" class="sheet troupe sponsors">
    <h2 data-text="heading" data-appear="pop"></h2>
    <div class="cast" data-each="people">
${card('#c6e6b4', 124, 'elephant')}
${card('#e2c4ee', 112, 'lion')}
    </div>
</section>`;

const texts = {
    parents: {
        heading: words('Ο θίασός μας', 'Our troupe'),
        hint: words('Οι πρωταγωνιστές της ημέρας. Πατήστε τους!', 'The stars of the day. Tap them!'),
    },
    godparents: { heading: words('Οι νονοί', 'Godparents') },
};

module.exports = { css, html, texts, labels: {}, pictures: { w_who: PAINTED } };
