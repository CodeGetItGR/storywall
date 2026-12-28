// His «Σκάστε τα μπαλόνια!»: twenty seconds of balloons over a painted sky, with the score and the clock in its corners.
const { words, PAINTED } = require('./shared.cjs');

const css = `/* The balloon game. The sky cuts with "clip": one that is "hidden" moves up when the keyboard reaches a balloon under its edge. */
.game { --paint: url(img/w_game.webp); --heading: #35398a; }
.game .hint { font-weight: 600; }
.fair {
    position: relative; max-width: 700px; height: 430px; margin: 20px auto 0; overflow: clip; border-radius: 44px 58px 40px 54px / 52px 42px 58px 44px;
    background: url(img/w_poem.webp) center / cover; box-shadow: inset 0 0 40px #fff8, 0 0 0 7px #fffdf7cc, 0 12px 30px #35398a33;
    font-weight: 800; user-select: none; -webkit-user-select: none;
}
.taps { --burst-y: 50%; position: absolute; inset: 0; border-radius: inherit; }
/* It rises from under the sky's edge to over it. How far it leans and to which side comes from where it is. With movement
   off it stands where --y says, under the score. */
.loose {
    --sway: calc(sin(var(--x) * 97) * 34px); --drift: calc(sin(var(--x) * 61) * 34px); --lean: calc(sin(var(--x) * 43) * 9deg);
    position: absolute; bottom: calc((1 - var(--y)) * (100% - 160px)); left: calc(1% + var(--x) * (99% - 79px)); width: 78px;
    animation: rise var(--time) linear both;
}
.loose img { display: block; width: 100%; }
.tally { position: absolute; z-index: 3; inset: 12px 14px auto; display: flex; justify-content: space-between; font-size: 19px; pointer-events: none; }
.tally p { padding: 5px 14px; border-radius: 99px; background: #fffdf7; }
.seconds::after { content: "\\2033"; }
.ready { position: absolute; z-index: 2; inset: 0; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 60px 20px 10px; }
.ready > p { font-size: 24px; line-height: 1.25; }
.ready .pill { margin: 0; }
@keyframes rise {
    from { transform: translate(0, 120px); }
    50% { transform: translate(var(--sway), -170px) rotate(var(--lean)); }
    to { transform: translate(var(--drift), -470px); }
}`;

const look = (balloon) => `            <button class="loose" data-item data-label="balloon" data-burst="stars"><img src="img/${balloon}.webp"></button>`;

const html = `<section data-section="game" data-burst="dust" class="sheet game">
    <h2 data-text="heading" data-appear="pop"></h2>
    <p class="hint" data-text="hint"></p>
    <div class="fair">
        <div class="taps" data-game="tap" data-seconds="20" data-burst="stars">
${['b0', 'b1', 'b2', 'b3', 'b4'].map(look).join('\n')}
        </div>
        <div class="tally">
            <p><span data-text="score"></span> <span data-text="scoreWord"></span></p>
            <p class="seconds" data-text="seconds"></p>
        </div>
        <div class="ready" data-unless="playing">
            <p data-text="ask" data-unless="result"></p>
            <p data-text="result"></p>
            <div class="pill" data-app="game-start"></div>
        </div>
    </div>
</section>`;

const texts = {
    game: {
        heading: words('Σκάστε τα μπαλόνια!', 'Pop the balloons!'),
        hint: words('Έχετε 20 δευτερόλεπτα. Παίζουν μικροί και μεγάλοι.', 'You have 20 seconds. For all ages.'),
        ask: words('Πόσα θα προλάβετε;', 'How many can you pop?'),
        start: words('Παίζουμε!', "Let's play!"),
        again: words('Πάλι!', 'Again!'),
        result: words('Σκάσατε {n} μπαλόνια!', 'You popped {n} balloons!'),
        resultOne: words('Σκάσατε 1 μπαλόνι!', 'You popped 1 balloon!'),
        record: words('Ρεκόρ: {n}', 'Best: {n}'),
        newRecord: words('Νέο ρεκόρ!', 'New best!'),
        scoreWord: words('μπαλόνια', 'balloons'),
        scoreWordOne: words('μπαλόνι', 'balloon'),
    },
};
const labels = { balloon: words('Μπαλόνι', 'Balloon') };
const pictures = {
    b0: words('Κόκκινο μπαλόνι', 'Red balloon'),
    b1: words('Πορτοκαλί μπαλόνι', 'Orange balloon'),
    b2: words('Μπλε μπαλόνι', 'Blue balloon'),
    b3: words('Πράσινο μπαλόνι', 'Green balloon'),
    b4: words('Μοβ μπαλόνι', 'Purple balloon'),
    w_game: PAINTED,
};

module.exports = { css, html, texts, labels, pictures };
