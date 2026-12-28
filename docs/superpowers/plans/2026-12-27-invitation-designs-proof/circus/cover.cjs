// His first screen behind the curtain: the ring under a turning sun, and the name on its paper card. All of it comes in when
// the curtain opens.
const { figure } = require('./figures.cjs');
const { EASE_IN_OUT, EASE_OUT, T, frames } = require('./moves.cjs');
const { words, PAINTED, cloud } = require('./shared.cjs');

const css = `/* The cover */
.cover { --paint: url(img/w_top.webp); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-height: min(100svh, 900px); padding: 0 0 74px; }
.cover::before { inset: 0; -webkit-mask: none; mask: none; }
.cover .land { bottom: 21%; }
.sun { position: absolute; z-index: -1; top: 62px; right: -18px; width: min(38vw, 210px); aspect-ratio: 1; }
.sun img { position: absolute; }
.sun .rays { inset: 0; width: 100%; animation: spin 26s linear infinite; }
.sun .face { inset: 20%; width: 60%; animation: sway 1.6s ease-in-out infinite alternate; }
.cover .balloon { top: 96px; left: 5%; }
.cover .bunting { z-index: 6; top: -6px; }

/* The tent, with the clown and the elephant in front of it */
.stage { position: relative; width: min(100%, 600px); aspect-ratio: 1 / 0.92; margin-top: 96px; }
.stage .figure { position: absolute; }
.stage .tent { top: 4%; left: 21%; width: 58%; }
.stage .clown { top: 41%; left: 1%; width: 32%; }
.stage .elephant { top: 34%; right: -1%; width: 41%; }
/* The stars come from its middle: they fly out of a place a little above the middle of what throws them */
.stage .burst { position: absolute; inset: 5% 0 -5%; pointer-events: none; }

.ticket { position: relative; width: min(92%, 560px); margin-top: 6px; padding: 14px 6px 26px; }
.title { width: min(88%, 520px); margin: 8px auto 0; padding: 0.08em 0 0.22em; font-family: var(--title-font); font-size: clamp(44px, 14.3vw, 88px); font-weight: 800; line-height: 1.2; }
.title [data-letter] { display: inline-block; }
.title [data-letter]:nth-child(4n + 1) { color: #d0412d; }
.title [data-letter]:nth-child(4n + 2) { color: #e89129; }
.title [data-letter]:nth-child(4n + 3) { color: #3c91b2; }
.title [data-letter]:nth-child(4n) { color: #5ba056; }
/* The name waves when the tent is tapped, letter by letter. From the tenth on they go together: a long name would
   keep the tent waiting. */
.cover:has(.tent[data-play="jump"]) .title [data-letter] { animation: letter-hop 0.56s calc(0.2s + min(var(--i), 9) * 0.08s); }

/* All of it comes in: the tent rises, the clown flies in, the elephant rolls in, and the letters fall one by one, from the
   fifteenth on together. What it does later stands in the same list, or it would come in again after each tap. */
.cover[data-seen] .tent { animation: tent-in 1s 0.5s backwards; }
.cover[data-seen] .burst { animation: burst 1.3s; }
.cover[data-seen] .clown { animation: sway 1.05s ease-in-out infinite alternate, clown-in 1.1s 1.2s backwards; }
.cover[data-seen] .clown[data-play="flip"] { animation: sway 1.05s ease-in-out infinite alternate, clown-in 1.1s 1.2s backwards, clown-flip 1.05s; }
.cover[data-seen] .elephant { animation: sway 1.05s ease-in-out infinite alternate, elephant-in 1.2s 1.5s backwards; }
.cover[data-seen] .title [data-letter] { animation: letter-in 0.7s calc(1.7s + min(var(--i), 14) * 0.11s) backwards; }
.cover[data-seen]:has(.tent[data-play="jump"]) .title [data-letter] { animation: letter-in 0.7s calc(1.7s + min(var(--i), 14) * 0.11s) backwards, letter-hop 0.56s calc(0.2s + min(var(--i), 9) * 0.08s); }

.invite { padding: 6px 12px 0; font-size: 19px; }
.when { margin: 2px 0 0; padding: 0 12px; color: var(--red); font-size: 24px; font-weight: 800; line-height: 1.25; }
.when .date:has(+ .time)::after { content: ","; }
.when .time { display: inline-block; }

/* The stars wait as long as this takes, and nothing of it shows */
@keyframes burst { from { opacity: 0; } }
${[
    frames('letter-hop', [T(), T(-55, -8), T(8, 4, 1.12, 0.86), T()]),
    frames('tent-in', ['translateY(60%) scale(0.3)', 'translateY(-8%) scale(1.08, 1.1)', 'scale(1.08, 0.9)', 'none'], EASE_OUT, [0, 0.55, 0.76, 1]),
    frames('clown-in', [
        'translate(90%, -60%) scale(0.2) rotate(400deg); opacity: 0',
        'translate(40%, -60%) scale(0.8) rotate(190deg); opacity: 1',
        'scale(1.14, 0.84)',
        'none',
    ]),
    frames('elephant-in', ['translateX(120%) rotate(40deg)', 'translateX(-7%) rotate(-12deg)', 'rotate(7deg)', 'none'], EASE_OUT),
    frames(
        'letter-in',
        ['translateY(-300%) scale(0.15) rotate(-220deg); opacity: 0', 'translateY(16%) scale(1.12, 0.9); opacity: 1', 'none'],
        EASE_IN_OUT,
        [0, 0.7, 1],
    ),
].join('\n')}`;

const html = `<section data-section="cover" data-appear="arrive" data-burst="dust" class="sheet cover">
    <div class="sun">
        <img class="rays" src="img/rays.webp" data-decor>
        <img class="face" src="img/sun.webp" data-decor>
    </div>
${cloud('cloud1', { top: 9, width: 190, seconds: 46, ahead: 16 })}
${cloud('cloud2', { top: 25, width: 140, seconds: 60, ahead: 41 })}
    <img class="land" src="img/l_day.webp" data-decor>
    <img class="balloon" src="img/aero.webp" data-decor>
    <div class="stage">
        ${['tent', 'clown', 'elephant'].map((name) => figure(name, '', { waits: true }).replaceAll('\n', '\n        ')).join('\n        ')}
        <div class="burst" data-appear="burst" data-burst="stars"></div>
    </div>
    <div class="ticket paper">
        <h1 class="title" data-text="title" data-letters data-fit></h1>
        <p class="invite" data-text="invite"></p>
        <p class="when" data-if="date"><span class="date" data-text="date"></span> <span class="time" data-text="time"></span></p>
        <div class="pill" data-app="rsvp-link"></div>
    </div>
    <div class="bunting" data-decor></div>
</section>`;

const texts = { cover: { invite: words('Σας προσκαλώ στη βάπτισή μου', 'You are invited to my baptism') } };

const pictures = {
    cloud1: words('Σύννεφο', 'Cloud'),
    cloud2: words('Σύννεφο', 'Cloud'),
    l_day: words('Λόφοι με σκηνές τσίρκου', 'Hills with circus tents'),
    rays: words('Ακτίνες ήλιου', 'Sun rays'),
    sun: words('Ήλιος', 'Sun'),
    w_top: PAINTED,
};

module.exports = { css, html, texts, labels: {}, pictures };
