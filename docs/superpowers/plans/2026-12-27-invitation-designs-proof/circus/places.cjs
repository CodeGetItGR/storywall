// His «Πού θα μας βρείτε»: a card for each place, with its swaying chapel or party tent.
const { words, PAINTED } = require('./shared.cjs');

const css = `/* The places */
.where { --paint: url(img/w_where.webp); padding-bottom: 330px; }
.where .balloon { right: 7%; bottom: 190px; }
/* One in a row on a phone and two on a computer. One alone, or a third, stands in the middle. */
.spots { display: flex; flex-wrap: wrap; justify-content: center; gap: 26px; max-width: 860px; margin: 24px auto 0; }
.spot { display: flex; flex: 1 1 min(100%, 290px); flex-direction: column; min-width: 0; padding: 14px 18px 26px; line-height: 1.4; }
@media (min-width: 646px) { .spot { max-width: calc(50% - 13px); } }
.venue { align-self: center; height: 190px; max-width: 100%; transform-origin: 50% 100%; animation: sway 2.2s ease-in-out infinite alternate; }
.about { margin-bottom: 16px; }
.about h3 { margin: 12px 0 2px; color: var(--red); font-size: 27px; font-weight: 800; line-height: 1.15; text-wrap: balance; }
.about .address { font-size: 16px; }
/* Next to each other the buttons stand in one line, whatever is written over them. */
.spot .pill { margin-top: auto; }`;

// kind: the place it is for. Without one, any other.
const card = (picture, kind = '') => `        <div class="spot paper" data-item${kind && `="${kind}"`} data-appear="pop">
            <img class="venue" src="img/${picture}.webp">
            <div class="about">
                <h3 data-text="sessions"></h3>
                <p data-text="name" data-if="sessions"></p>
                <h3 data-text="name" data-unless="sessions"></h3>
                <p class="address" data-text="address"></p>
            </div>
            <div class="pill" data-app="map"></div>
        </div>`;

const html = `<section data-section="places" data-burst="dust" class="sheet where">
    <h2 data-text="heading" data-appear="pop"></h2>
    <div class="spots" data-each="items">
${card('chapel', 'ceremony')}
${card('party')}
    </div>
    <img class="land" src="img/l_day.webp" data-decor>
    <img class="balloon" src="img/aero.webp" data-decor>
</section>`;

const texts = { places: { heading: words('Πού θα μας βρείτε', 'Where to find us') } };

const pictures = {
    chapel: words('Ξωκλήσι με μπλε τρούλο', 'Chapel with a blue dome'),
    party: words('Σκηνή με στρωμένο τραπέζι', 'Tent with a laid table'),
    w_where: PAINTED,
};

module.exports = { css, html, texts, labels: {}, pictures };
