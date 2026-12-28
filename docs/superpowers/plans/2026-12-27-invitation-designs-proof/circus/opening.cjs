// His red curtain, with the little flags along its top and his line on it. The app draws and moves it (CurtainOpening): a
// design only brings the pictures and the words. What comes in behind it is in cover.cjs.
const { words } = require('./shared.cjs');

const opening = {
    id: 'curtain',
    pictures: { curtain: 'img/curtain.webp', trim: 'img/flags.webp' },
    text: words('Κυρίες, κύριοι και παιδιά…', 'Ladies, gentlemen and children…'),
};

const pictures = { curtain: words('Κόκκινη κουρτίνα', 'Red curtain') };

module.exports = { opening, pictures };
