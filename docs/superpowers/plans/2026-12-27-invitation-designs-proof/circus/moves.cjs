// His page's movements as @keyframes that move exactly as before: the page eased each whole movement, CSS eases each
// step, so every step gets its own slice of the whole curve.
const lerp = (a, b, t) => a + (b - a) * t;
const slice = ([x1, y1, x2, y2], from, to) => {
    const cut = (pts, t) => {
        const rows = [pts];
        while (rows.at(-1).length > 1)
            rows.push(
                rows
                    .at(-1)
                    .slice(1)
                    .map((p, i) => [lerp(rows.at(-1)[i][0], p[0], t), lerp(rows.at(-1)[i][1], p[1], t)]),
            );
        return [rows.map((r) => r[0]), rows.map((r) => r.at(-1)).reverse()];
    };
    let pts = [[0, 0], [x1, y1], [x2, y2], [1, 1]];
    if (from > 0) pts = cut(pts, from)[1];
    if (to < 1) pts = cut(pts, (to - from) / (1 - from))[0];
    const [a, b, c, d] = pts;
    const n = ([x, y]) => [(x - a[0]) / (d[0] - a[0]), (y - a[1]) / (d[1] - a[1])];
    return [...n(b), ...n(c)].map((v) => +v.toFixed(3)).join(', ');
};
// Where on a curve a part of the movement is done, and when.
const at = ([x1, y1, x2, y2], part) => {
    const f = (a, b, t) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t * t + t ** 3;
    let [low, high] = [0, 1];
    for (let i = 0; i < 60; i++) {
        const middle = (low + high) / 2;
        if (f(y1, y2, middle) < part) low = middle;
        else high = middle;
    }
    return { t: (low + high) / 2, x: f(x1, x2, (low + high) / 2) };
};
const EASE_IN_OUT = [0.42, 0, 0.58, 1];
const EASE_OUT = [0, 0, 0.58, 1];

// His T(): up, turned, wider and higher.
const T = (y = 0, r = 0, x = 1, z = 1) => `translateY(${y}%) rotate(${r}deg) scale(${x}, ${z})`;
// His jump: it crouches, flies up by so much of its height, lands flat and bounces once.
const jump = (h) => [
    T(), T(0, 0, 1.14, 0.8), T(-h, 0, 0.92, 1.12), T(+(-h * 0.98).toFixed(2), 0, 0.97, 1.04), T(0, 0, 1.16, 0.78),
    T(+(-h * 0.18).toFixed(2), 0, 0.97, 1.06), T(),
];

// A movement from its poses, each a transform that other properties can follow ("rotate(5deg); opacity: 0"). places: when
// each pose is reached, evenly without them.
const frames = (name, poses, curve = EASE_IN_OUT, places) => {
    const cuts = poses
        .map((_, i) => (places ? places[i] : i / (poses.length - 1)))
        .map((p) => (p === 0 ? { t: 0, x: 0 } : p === 1 ? { t: 1, x: 1 } : at(curve, p)));
    const steps = poses.map((pose, i) => {
        const easing =
            i < poses.length - 1 ? ` animation-timing-function: cubic-bezier(${slice(curve, cuts[i].t, cuts[i + 1].t)});` : '';
        return `    ${+(cuts[i].x * 100).toFixed(2)}% { transform: ${pose};${easing} }`;
    });
    return `@keyframes ${name} {\n${steps.join('\n')}\n}`;
};

module.exports = { EASE_IN_OUT, EASE_OUT, T, jump, frames };
