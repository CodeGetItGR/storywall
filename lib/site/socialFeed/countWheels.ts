type CountWheel = {
    className: string;
    digits: string;
    // When it turns to its next digit, in percent of the count.
    starts: readonly number[];
};

const FIRST = 'bg-[linear-gradient(90deg,#ee5f68,#f27b5c)]';
const LAST = 'bg-[linear-gradient(90deg,#f27b5c,#f7974f)]';

// The digits each wheel of the example's four numbers goes through: 248 photos, 36 videos, 64 wishes, 86 guests.
export const COUNT_WHEELS: readonly CountWheel[][] = [
    [
        { className: 'bg-[linear-gradient(90deg,#ee5f68,#f17260)]', digits: '12', starts: [26.51] },
        {
            className: 'bg-[linear-gradient(90deg,#f17260,#f48457)]',
            digits: '5678901234',
            starts: [8.38, 12.91, 17.45, 21.98, 26.51, 35.58, 40.11, 49.18, 58.24],
        },
        {
            className: 'bg-[linear-gradient(90deg,#f48457,#f7974f)]',
            digits: '0987541962849368',
            starts: [3.85, 8.38, 12.91, 17.45, 21.98, 26.51, 31.04, 35.58, 40.11, 44.64, 49.18, 53.71, 58.24, 62.77, 67.31],
        },
    ],
    [
        { className: FIRST, digits: '123', starts: [11.92, 36.54] },
        { className: LAST, digits: '792468023456', starts: [5.77, 11.92, 18.08, 24.23, 30.38, 36.54, 42.69, 48.85, 55, 61.15, 67.31] },
    ],
    [
        { className: FIRST, digits: '23456', starts: [4.81, 16.17, 33.22, 55.94] },
        { className: LAST, digits: '8260481479134', starts: [4.81, 10.49, 16.17, 21.85, 27.53, 33.22, 38.9, 44.58, 50.26, 55.94, 61.63, 67.31] },
    ],
    [
        { className: FIRST, digits: '45678', starts: [6.73, 17.74, 34.27, 50.79] },
        { className: LAST, digits: '9382592681356', starts: [6.73, 12.24, 17.74, 23.25, 28.76, 34.27, 39.77, 45.28, 50.79, 56.29, 61.8, 67.31] },
    ],
];
