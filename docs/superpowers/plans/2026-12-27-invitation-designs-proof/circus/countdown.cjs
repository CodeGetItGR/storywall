// His countdown: four balloons with a number on each, over a Ferris wheel in slowly turning light.
const { words, PAINTED } = require('./shared.cjs');

const css = `/* The countdown */
.countdown { --paint: url(img/w_time.webp); padding: 70px 14px 420px; }
.countdown .land { z-index: -1; }
.beams { position: absolute; z-index: -2; inset: -20px 0 0; overflow: hidden; mask: linear-gradient(#0000, #000 160px); }
.beams img { position: absolute; top: 44%; left: 50%; width: max(130vw, 1000px); translate: -50% -50%; animation: spin 80s linear infinite; }
.count { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; max-width: 600px; margin: 26px auto 0; }
.unit { position: relative; aspect-ratio: 180 / 230; color: #fff; text-shadow: 0 2px 3px #0005; animation: float 1.7s ease-in-out infinite alternate; }
.unit:nth-child(2n) { animation-delay: -1s; }
.unit img { position: absolute; inset: 0; width: 100%; }
.number, .word { position: relative; display: block; }
.number { padding-top: 27%; font-size: clamp(25px, 7.6vw, 46px); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; }
/* His font has no figures of one width. The seconds change all the time, so each of theirs stands in a place as wide as the
   widest and they don't jump. The others stand as close as his. */
.unit:last-child [data-letter] { display: inline-block; min-width: 0.74em; margin: 0 -0.03em; }
.word { font-size: clamp(13px, 3.4vw, 17px); font-weight: 600; }
.wheel { position: absolute; z-index: -1; bottom: 168px; left: 50%; width: 290px; height: 250px; translate: -50% 0; }
.wheel img { position: absolute; }
.wheel .stand { top: 62px; left: 60px; width: 170px; }
.wheel .rim { top: -76px; left: 0; width: 290px; animation: spin 16s linear infinite; }`;

// Letters made larger on the phone still stay on their balloon. Not the seconds: they would be measured again each time.
const unit = (balloon, number, word, fit = ' data-fit') => `        <div class="unit">
            <img src="img/${balloon}.webp" data-decor>
            <b class="number" data-text="${number}" data-letters${fit}></b>
            <span class="word" data-text="${word}" data-fit></span>
        </div>`;

const html = `<section data-section="countdown" data-burst="dust" class="sheet countdown">
    <div class="beams"><img src="img/wrays.webp" data-decor></div>
    <h2 data-text="heading" data-appear="pop"></h2>
    <div class="count">
${unit('b0', 'days', 'daysWord')}
${unit('b2', 'hours', 'hoursWord')}
${unit('b3', 'minutes', 'minutesWord')}
${unit('b4', 'seconds', 'secondsWord', '')}
    </div>
    <div class="wheel">
        <img class="stand" src="img/stand.webp" data-decor>
        <img class="rim" src="img/ferris.webp" data-decor>
    </div>
    <img class="land" src="img/l_rose.webp" data-decor>
</section>`;

const texts = {
    countdown: {
        heading: words('Η παράσταση αρχίζει σε', 'The show starts in'),
        daysWord: words('ημέρες', 'days'),
        hoursWord: words('ώρες', 'hours'),
        minutesWord: words('λεπτά', 'minutes'),
        secondsWord: words('δεύτερα', 'seconds'),
    },
};

const pictures = {
    b3: words('Πράσινο μπαλόνι', 'Green balloon'),
    b4: words('Μοβ μπαλόνι', 'Purple balloon'),
    ferris: words('Ρόδα λούνα παρκ', 'Ferris wheel'),
    l_rose: words('Ροζ λόφοι με σκηνές', 'Pink hills with tents'),
    stand: words('Βάση της ρόδας', 'Ferris wheel stand'),
    w_time: PAINTED,
    wrays: words('Ακτίνες φωτός', 'Rays of light'),
};

module.exports = { css, html, texts, labels: {}, pictures };
