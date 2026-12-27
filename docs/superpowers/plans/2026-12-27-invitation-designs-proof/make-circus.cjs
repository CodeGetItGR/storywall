// Writes the proof's design folder from the circus page's troupe. Its lists of poses become @keyframes that move exactly as before:
// the page eased each whole movement, CSS eases each step, so every step gets its own slice of the whole curve.
const fs = require('fs');
const out = process.argv[2];
const lerp = (a, b, t) => a + (b - a) * t;
const slice = ([x1, y1, x2, y2], from, to) => {
    const cut = (pts, t) => { const rows = [pts]; while (rows.at(-1).length > 1) rows.push(rows.at(-1).slice(1).map((p, i) => [lerp(rows.at(-1)[i][0], p[0], t), lerp(rows.at(-1)[i][1], p[1], t)])); return [rows.map((r) => r[0]), rows.map((r) => r.at(-1)).reverse()]; };
    let pts = [[0, 0], [x1, y1], [x2, y2], [1, 1]];
    if (from > 0) pts = cut(pts, from)[1];
    if (to < 1) pts = cut(pts, (to - from) / (1 - from))[0];
    const [a, b, c, d] = pts; const n = ([x, y]) => [(x - a[0]) / (d[0] - a[0]), (y - a[1]) / (d[1] - a[1])];
    return [...n(b), ...n(c)].map((v) => +v.toFixed(3)).join(', ');
};
const at = (curve, p) => { const [x1, y1, x2, y2] = curve; const f = (a, b, t) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t * t + t ** 3; let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f(y1, y2, m) < p ? (lo = m) : (hi = m); } return { t: (lo + hi) / 2, x: f(x1, x2, (lo + hi) / 2) }; };
const IO = [0.42, 0, 0.58, 1], OUT = [0, 0, 0.58, 1];
const T = (y = 0, r = 0, x = 1, z = 1) => (y || r || x !== 1 || z !== 1 ? `translateY(${y}%) rotate(${r}deg) scale(${x}, ${z})` : 'translateY(0%) rotate(0deg) scale(1, 1)');
const jump = (h) => [T(), T(0, 0, 1.14, 0.8), T(-h, 0, 0.92, 1.12), T(+(-h * 0.98).toFixed(2), 0, 0.97, 1.04), T(0, 0, 1.16, 0.78), T(+(-h * 0.18).toFixed(2), 0, 0.97, 1.06), T()];
const frames = (name, poses, curve = IO, places) => {
    const cuts = poses.map((_, i) => (places ? places[i] : i / (poses.length - 1))).map((p) => (p === 0 ? { t: 0, x: 0 } : p === 1 ? { t: 1, x: 1 } : at(curve, p)));
    return `@keyframes ${name} {\n${poses.map((pose, i) => `    ${+(cuts[i].x * 100).toFixed(2)}% { transform: ${pose};${i < poses.length - 1 ? ` animation-timing-function: cubic-bezier(${slice(curve, cuts[i].t, cuts[i + 1].t)});` : ''} }`).join('\n')}\n}`;
};
const moves = [
    frames('tiger-jump', jump(26)), frames('head-jump', jump(53)), frames('drum-squash', [T(), T(0, 0, 1.05, 0.9), T(), T(0, 0, 1.06, 0.88), T()]),
    frames('horse-rear', ['rotate(0deg)', 'rotate(18deg)', 'rotate(11deg)', 'rotate(19deg)', 'rotate(0deg)']),
    frames('elephant-jump', jump(22)), frames('trunk-up', [T(), T(-105), T(-105), T()]), frames('ball-squash', [T(), T(0, 0, 1.05, 0.9), T(), T(0, 0, 1.07, 0.87), T()]),
    frames('hat-toss', [T(), T(6, 0, 1.06, 0.9), T(-62, 380), T(-62, 400), T(0, 720, 1.1, 0.82), T(0, 720)]), frames('lion-bounce', [T(), T(0, 0, 1.06, 0.91), T(0, 0, 0.97, 1.04), T(), T(0, 0, 1.07, 0.9), T()]),
    frames('pop', ['scale(0.6) rotate(-5deg)', 'scale(1.08) rotate(2deg)', 'scale(1) rotate(0deg)'], OUT, [0, 0.6, 1]),
].join('\n');
const img = (cls, file, left, top, width, origin) => `                <img class="${cls}" src="img/${file}.webp" style="left: ${left}%; top: ${top}%; width: ${width}%; transform-origin: ${origin}">`;
const card = (color, width, name, ratio, move, pics, label) => `        <div class="card" data-item data-appear="pop">
            <div class="ring" style="--ring: ${color}">
                <button class="figure ${name}" style="width: ${width}px; aspect-ratio: ${ratio}" data-on-tap="${move}" data-on-seen="${move}" data-label="${name}"${name === 'lion' ? ' data-burst="stars"' : ''}>
${pics.map((p) => '    ' + p).join('\n')}
                </button>
            </div>
            <b class="name" data-text="name"></b>${label ? '\n            <span data-text="label"></span>' : ''}
        </div>`;
const html = `<!doctype html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Το τσίρκο</title>
<style>
:root { --ink: #4a2a22; --red: #c43a2c; --heading: #a32a2c; }
body { background: #bfe4f1; color: var(--ink); font: 17px/1.55 var(--body-font); text-align: center; }

/* A painted sheet over the one before it, with a wet edge */
.sheet { position: relative; padding: 64px 20px 110px; isolation: isolate; }
.sheet::before {
    content: ""; position: absolute; z-index: -1; inset: -70px 0 0;
    background: url(img/w_who.webp) center / cover;
    -webkit-mask: url(img/edge.webp) top center / max(100%, 900px) 90px no-repeat, linear-gradient(#000 0 0) 0 89px / 100% 100% no-repeat;
    mask: url(img/edge.webp) top center / max(100%, 900px) 90px no-repeat, linear-gradient(#000 0 0) 0 89px / 100% 100% no-repeat;
}
h2 { max-width: 14em; margin: 0 auto 8px; color: var(--heading); font-family: var(--title-font); font-size: clamp(34px, 8.4vw, 52px); font-weight: 800; line-height: 1.08; text-wrap: balance; }
.hint { max-width: 30em; margin: 0 auto; color: #5c1f1c; font-size: 18px; font-weight: 600; text-wrap: balance; }

/* The troupe */
.cast { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 18px 14px; max-width: 480px; margin: 30px auto 0; }
.card { margin-top: 34px; padding: 0 8px 16px; border-radius: 44px 58px 40px 54px / 52px 42px 58px 44px; background: #fffdf7ea; box-shadow: inset 0 0 26px #e9b98a55, 0 0 0 1px #d9b58f40, 0 10px 26px #6a3a5a22; line-height: 1.3; }
.ring {
    position: relative; display: flex; align-items: flex-end; justify-content: center; height: 170px; margin: -34px 0 10px;
    background: radial-gradient(circle at 50% 104px, #0000 50px, #0001 63px, #0000 66px), radial-gradient(circle at 42% 92px, #fff9, #0000 46px), radial-gradient(circle at 50% 104px, var(--ring) 62px, #0000 65px);
}
.name { display: block; color: var(--red); font-size: 22px; font-weight: 800; }
.figure { position: relative; display: block; }
.figure img { position: absolute; height: auto; }
.figure:focus-visible { outline: 4px solid #1d6f8f; outline-offset: 3px; }

/* Always moving */
.head { animation: nod 0.95s ease-in-out infinite alternate; }
.trunk { animation: nod 1.1s ease-in-out infinite alternate; }
.tail { animation: nod 0.5s ease-in-out infinite alternate; }
.horse img { animation: trot 0.45s ease-in-out infinite alternate; }
.lion .body { animation: breathe 0.9s ease-in-out infinite alternate; }
.elephant { animation: sway 1.05s ease-in-out infinite alternate; transform-origin: 50% 100%; }

/* On tap, and once when they come on screen */
.tiger[data-play="jump"] .body { animation: tiger-jump 0.8s; }
.tiger[data-play="jump"] .head { animation: nod 0.95s ease-in-out infinite alternate, head-jump 0.8s; }
.tiger[data-play="jump"] .drum { animation: drum-squash 0.85s; }
.horse[data-play="rear"] img { animation: trot 0.45s ease-in-out infinite alternate, horse-rear 1.2s; }
.elephant[data-play="jump"] .body { animation: elephant-jump 0.82s; }
.elephant[data-play="jump"] .trunk { animation: nod 1.1s ease-in-out infinite alternate, trunk-up 0.82s; }
.elephant[data-play="jump"] .ball { animation: ball-squash 0.9s; }
.lion[data-play="toss"] .hat { animation: hat-toss 1.25s; }
.lion[data-play="toss"] .body { animation: breathe 0.9s ease-in-out infinite alternate, lion-bounce 1.3s; }
[data-appear="pop"][data-seen] { animation: pop 0.62s; }

@keyframes nod { from { rotate: -7deg; } to { rotate: 7deg; } }
@keyframes sway { from { rotate: -4deg; } to { rotate: 4deg; } }
@keyframes breathe { from { scale: 1 1; } to { scale: 1.02 0.97; } }
@keyframes trot { from { rotate: 0deg; translate: 0 0; } to { rotate: 4deg; translate: 0 -3%; } }
${moves}
</style>
</head>
<body>

<section data-section="parents" class="sheet">
    <h2 data-text="heading" data-appear="pop"></h2>
    <p class="hint" data-text="hint"></p>
    <div class="cast" data-each="people">
${card('#ffd98a', 86, 'tiger', '191 / 367', 'jump', [img('drum', 'drum', 0, 65.4, 100, '50% 50%'), img('body', 'tiger', 0, 18.26, 77.49, '52.7% 99.5%'), img('head', 'thead', 9.95, 0, 59.69, '51.8% 83.8%')], true)}
${card('#bfe4f1', 102, 'horse', '242 / 404', 'rear', [img('body', 'horse', 0, 0, 100, '80% 98%')], true)}
    </div>
</section>

<section data-section="godparents" class="sheet">
    <h2 data-text="heading" data-appear="pop"></h2>
    <div class="cast" data-each="people">
${card('#c6e6b4', 124, 'elephant', '298 / 399', 'jump', [img('ball', 'ball', 10.74, 67.67, 77.85, '50% 50%'), img('trunk', 'trunk', 0, 28.82, 25.5, '78.9% 56.4%'), img('body', 'elephant', 8.39, 0, 91.61, '39.2% 100.4%')], false)}
${card('#e2c4ee', 112, 'lion', '424 / 600', 'toss', [img('podium', 'podium', 0, 74.67, 100, '50% 50%'), img('tail', 'tail', 0.71, 49.5, 26.18, '99.1% 92.3%'), img('body', 'lion', 19.81, 17, 69.58, '43.7% 99.2%'), img('hat', 'hat', 36.32, 0, 29.48, '47.2% 92.8%')], false)}
    </div>
</section>

</body>
</html>
`;
const w = (el, en) => ({ el, en });
const json = {
    format: 1, name: 'Το τσίρκο', eventTypes: ['BAPTISM'], fonts: { title: 'Playpen Sans', body: 'Playpen Sans' },
    colors: { text: '#4a2a22', primary: '#c43a2c', secondary: '#ffd257', buttonBg: '#c43a2c', buttonText: '#ffffff', page: '#bfe4f1' },
    texts: {
        parents: { heading: w('Ο θίασός μας', 'Our troupe'), hint: w('Οι πρωταγωνιστές της ημέρας. Πατήστε τους!', 'The stars of the day. Tap them!') },
        godparents: { heading: w('Οι νονοί', 'Godparents') },
    },
    labels: { tiger: w('Τίγρης, πηδάει', 'Tiger, jumps'), horse: w('Άλογο, σηκώνεται όρθιο', 'Horse, rears up'), elephant: w('Ελέφαντας, πηδάει', 'Elephant, jumps'), lion: w('Λιοντάρι, πετάει το καπέλο', 'Lion, tosses its hat') },
    pictures: {
        'img/ball.webp': w('Μπάλα', 'Ball'), 'img/drum.webp': w('Τύμπανο', 'Drum'), 'img/edge.webp': w('Άκρη νερομπογιάς', 'Watercolour edge'), 'img/elephant.webp': w('Ελέφαντας', 'Elephant'),
        'img/hat.webp': w('Καπέλο', 'Hat'), 'img/horse.webp': w('Άλογο', 'Horse'), 'img/lion.webp': w('Λιοντάρι', 'Lion'), 'img/podium.webp': w('Βάθρο', 'Podium'), 'img/tail.webp': w('Ουρά λιονταριού', "Lion's tail"),
        'img/thead.webp': w('Κεφάλι τίγρη', "Tiger's head"), 'img/tiger.webp': w('Σώμα τίγρη', "Tiger's body"), 'img/trunk.webp': w('Προβοσκίδα', "Elephant's trunk"), 'img/w_who.webp': w('Ζωγραφισμένο φόντο', 'Painted background'),
    },
};
fs.writeFileSync(`${out}/index.html`, html);
fs.writeFileSync(`${out}/design.json`, JSON.stringify(json, null, 4) + '\n');
