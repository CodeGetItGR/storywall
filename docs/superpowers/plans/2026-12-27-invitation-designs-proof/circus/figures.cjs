// His troupe: each figure's pictures, where they join, how it always moves and what it does on a tap. Sections stand a
// figure where they want it with figure(name, style).
const { T, jump, frames } = require('./moves.cjs');
const { words } = require('./shared.cjs');

// Each picture: its class, its file, left, top and width in hundredths of the figure, and the point it turns around.
const FIGURES = {
    tiger: {
        ratio: '191 / 367',
        move: 'jump',
        parts: [
            ['drum', 'drum', 0, 65.4, 100, '50% 50%'],
            ['body', 'tiger', 0, 18.26, 77.49, '52.7% 99.5%'],
            ['head', 'thead', 9.95, 0, 59.69, '51.8% 83.8%'],
        ],
    },
    horse: { ratio: '242 / 404', move: 'rear', parts: [['body', 'horse', 0, 0, 100, '80% 98%']] },
    elephant: {
        ratio: '298 / 399',
        move: 'jump',
        parts: [
            ['ball', 'ball', 10.74, 67.67, 77.85, '50% 50%'],
            ['trunk', 'trunk', 0, 28.82, 25.5, '78.9% 56.4%'],
            ['body', 'elephant', 8.39, 0, 91.61, '39.2% 100.4%'],
        ],
    },
    lion: {
        ratio: '424 / 600',
        move: 'toss',
        stars: true,
        parts: [
            ['podium', 'podium', 0, 74.67, 100, '50% 50%'],
            ['tail', 'tail', 0.71, 49.5, 26.18, '99.1% 92.3%'],
            ['body', 'lion', 19.81, 17, 69.58, '43.7% 99.2%'],
            ['hat', 'hat', 36.32, 0, 29.48, '47.2% 92.8%'],
        ],
    },
    clown: {
        ratio: '202 / 331',
        move: 'flip',
        parts: [
            ['arm', 'arm', 61.39, 44.11, 38.61, '12.8% 40%'],
            ['arm-down', 'armL', 0, 46.83, 33.66, '85.3% 31.3%'],
            ['body', 'clown', 7.92, 0, 81.68, '50% 50%'],
        ],
    },
    tent: {
        ratio: '311 / 297',
        move: 'jump',
        stars: true,
        parts: [
            ['body', 'tent', 0, 5.05, 100, '49.5% 99.6%'],
            ['flag', 'flag', 39.55, 0, 11.25, '91.4% 47.1%'],
        ],
    },
};

// waits: it only plays on a tap, and not by itself when it is first seen.
const figure = (name, style, { waits = false } = {}) => {
    const { ratio, move, stars, parts } = FIGURES[name];
    const marks = [`data-on-tap="${move}"`, !waits && `data-on-seen="${move}"`, `data-label="${name}"`, stars && 'data-burst="stars"'];
    const pictures = parts.map(
        ([part, file, left, top, width, origin]) =>
            `<img class="${part}" src="img/${file}.webp" style="left: ${left}%; top: ${top}%; width: ${width}%; transform-origin: ${origin}">`,
    );
    return `<button class="figure ${name}" style="${[style, `aspect-ratio: ${ratio}`].filter(Boolean).join('; ')}" ${marks.filter(Boolean).join(' ')}>
    ${pictures.join('\n    ')}
</button>`;
};

const css = `/* The troupe */
.figure { position: relative; display: block; }
.figure img { position: absolute; }
.figure:focus-visible { outline: 4px solid #1d6f8f; outline-offset: 3px; }

/* Always moving */
.head { animation: nod 0.95s ease-in-out infinite alternate; }
.trunk { animation: nod 1.1s ease-in-out infinite alternate; }
.tail { animation: nod 0.5s ease-in-out infinite alternate; }
.flag { animation: nod 0.4s ease-in-out infinite alternate; }
.arm { animation: wave 0.32s ease-in-out infinite alternate; }
.horse img { animation: trot 0.45s ease-in-out infinite alternate; }
:is(.lion, .tent) .body { animation: breathe 0.9s ease-in-out infinite alternate; }
.elephant, .clown { animation: sway 1.05s ease-in-out infinite alternate; transform-origin: 50% 100%; }

/* The stars come from under the tent, and when the lion's hat lands at its feet */
.tent { --burst-y: 80%; }
.lion { --burst-delay: 1.1s; }

/* On a tap, and once when they come on screen */
.tiger[data-play="jump"] .body { animation: tiger-jump 0.8s; }
.tiger[data-play="jump"] .head { animation: nod 0.95s ease-in-out infinite alternate, head-jump 0.8s; }
.tiger[data-play="jump"] .drum { animation: drum-squash 0.85s; }
.horse[data-play="rear"] img { animation: trot 0.45s ease-in-out infinite alternate, horse-rear 1.2s; }
.elephant[data-play="jump"] .body { animation: elephant-jump 0.82s; }
.elephant[data-play="jump"] .trunk { animation: nod 1.1s ease-in-out infinite alternate, trunk-up 0.82s; }
.elephant[data-play="jump"] .ball { animation: ball-squash 0.9s; }
.lion[data-play="toss"] .hat { animation: hat-toss 1.25s; }
.lion[data-play="toss"] .body { animation: breathe 0.9s ease-in-out infinite alternate, lion-bounce 1.3s; }
.clown[data-play="flip"] { animation: sway 1.05s ease-in-out infinite alternate, clown-flip 1.05s; }
.tent[data-play="jump"] .body { animation: breathe 0.9s ease-in-out infinite alternate, tent-jump 0.75s; }
.tent[data-play="jump"] .flag { animation: nod 0.4s ease-in-out infinite alternate, flag-jump 0.75s; }

@keyframes trot { from { rotate: 0deg; translate: 0 0; } to { rotate: 4deg; translate: 0 -3%; } }
@keyframes wave { from { rotate: -10deg; } to { rotate: -54deg; } }
${[
    frames('tiger-jump', jump(26)),
    frames('head-jump', jump(53)),
    frames('drum-squash', [T(), T(0, 0, 1.05, 0.9), T(), T(0, 0, 1.06, 0.88), T()]),
    frames('horse-rear', ['rotate(0deg)', 'rotate(18deg)', 'rotate(11deg)', 'rotate(19deg)', 'rotate(0deg)']),
    frames('elephant-jump', jump(22)),
    frames('trunk-up', [T(), T(-105), T(-105), T()]),
    frames('ball-squash', [T(), T(0, 0, 1.05, 0.9), T(), T(0, 0, 1.07, 0.87), T()]),
    frames('hat-toss', [T(), T(6, 0, 1.06, 0.9), T(-62, 380), T(-62, 400), T(0, 720, 1.1, 0.82), T(0, 720)]),
    frames('lion-bounce', [T(), T(0, 0, 1.06, 0.91), T(0, 0, 0.97, 1.04), T(), T(0, 0, 1.07, 0.9), T()]),
    frames('clown-flip', [T(), T(6, 0, 1.1, 0.84), T(-50, -180), T(-10, -352), T(0, -360, 1.14, 0.82), T(0, -360)]),
    frames('tent-jump', jump(12)),
    frames('flag-jump', jump(240)),
].join('\n')}`;

const labels = {
    tiger: words('Τίγρης, πηδάει', 'Tiger, jumps'),
    horse: words('Άλογο, σηκώνεται όρθιο', 'Horse, rears up'),
    elephant: words('Ελέφαντας, πηδάει', 'Elephant, jumps'),
    lion: words('Λιοντάρι, πετάει το καπέλο', 'Lion, tosses its hat'),
    clown: words('Κλόουν, κάνει τούμπα', 'Clown, does a somersault'),
    tent: words('Σκηνή τσίρκου', 'Circus tent'),
};

const pictures = {
    arm: words('Χέρι κλόουν', "Clown's arm"),
    armL: words('Χέρι κλόουν', "Clown's arm"),
    ball: words('Μπάλα', 'Ball'),
    clown: words('Κλόουν', 'Clown'),
    drum: words('Τύμπανο', 'Drum'),
    elephant: words('Ελέφαντας', 'Elephant'),
    flag: words('Σημαία', 'Flag'),
    hat: words('Καπέλο', 'Hat'),
    horse: words('Άλογο', 'Horse'),
    lion: words('Λιοντάρι', 'Lion'),
    podium: words('Βάθρο', 'Podium'),
    tail: words('Ουρά λιονταριού', "Lion's tail"),
    tent: words('Σκηνή τσίρκου', 'Circus tent'),
    thead: words('Κεφάλι τίγρη', "Tiger's head"),
    tiger: words('Σώμα τίγρη', "Tiger's body"),
    trunk: words('Προβοσκίδα', "Elephant's trunk"),
};

module.exports = { figure, css, labels, pictures };
