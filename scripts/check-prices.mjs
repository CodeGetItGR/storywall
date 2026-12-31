// Reads the live prices and checks them, before a release and after it:
//   node scripts/check-prices.mjs https://the-server.example [--two 10 --three 15 --feed 15 --extension 60]
// The numbers are the percentages set in the admin's shared prices. It changes nothing. It fails when a package price is
// off, an event type has no prices, or an older plan is still on sale.
import { pathToFileURL } from 'node:url';

export const DEFAULT_RULES = { two: 10, three: 15, feed: 15, extension: 60 };

// What each package is made of, and which discount it has. Social Feed has QR photos and the guest book in it.
const SINGLES = ['INVITATION', 'FEED', 'QR', 'WISHBOOK'];
const PACKAGES = {
    QR_WISHBOOK: { parts: ['QR', 'WISHBOOK'], rule: 'two' },
    INVITATION_QR: { parts: ['INVITATION', 'QR'], rule: 'two' },
    INVITATION_BOOK: { parts: ['INVITATION', 'WISHBOOK'], rule: 'two' },
    INVITATION_QR_BOOK: { parts: ['INVITATION', 'QR', 'WISHBOOK'], rule: 'three' },
    ALL: { parts: ['INVITATION', 'FEED'], rule: 'feed' },
};

const print = (text) => process.stdout.write(`${text}\n`);
const money = (cents) => (cents / 100).toFixed(2);

// That part of a price, to the nearest one ending in ,99. Exactly 50 cents goes up. The server's rule.
export const percentOf = (cents, percent) => Math.floor((cents * percent + 5000) / 10000) * 100 - 1;

const nameOf = (plan) => (plan.maxMembers === null ? plan.product : `${plan.product} ${plan.maxMembers}`);

function checkType(plans, rules) {
    const problems = plans.filter((plan) => !plan.product).map((plan) => `the older plan ${plan.code} is still on sale`);
    const sold = new Map();
    for (const plan of plans.filter((entry) => entry.product)) {
        const [option, ...others] = plan.initialOptions;
        if (!option || others.length > 0 || option.months !== 12) problems.push(`${nameOf(plan)} is not sold for 12 months alone`);
        else sold.set(nameOf(plan), { plan, price: option.priceAmountMinor });
    }
    if (sold.size === 0) return { lines: [], problems: [...problems, 'it has no prices'] };

    const sizes = plans.filter((plan) => plan.product === 'FEED').map((plan) => plan.maxMembers);
    const expected = new Map();
    for (const [product, { parts, rule }] of Object.entries(PACKAGES)) {
        for (const size of parts.includes('FEED') ? sizes : [null]) {
            const prices = parts.map((part) => sold.get(part === 'FEED' ? nameOf({ product: part, maxMembers: size }) : part)?.price);
            if (prices.includes(undefined)) continue;
            const sum = prices.reduce((total, price) => total + price, 0);
            expected.set(nameOf({ product, maxMembers: size }), { sum, price: Math.min(sum, percentOf(sum, 100 - rules[rule])) });
        }
    }

    for (const [name, { price }] of expected) {
        const actual = sold.get(name)?.price;
        if (actual === undefined) problems.push(`${name} is not on sale (should be ${money(price)})`);
        else if (actual !== price) problems.push(`${name} costs ${money(actual)} and should cost ${money(price)}`);
    }
    for (const [name, { plan, price }] of sold) {
        if (!SINGLES.includes(plan.product) && !expected.has(name)) problems.push(`${name} is on sale, but not everything in it is`);
        const [extension] = plan.extensionOptions.filter(({ months }) => months === 12);
        const wanted = percentOf(price, rules.extension);
        if (extension?.priceAmountMinor !== wanted) {
            problems.push(
                `12 more months of ${name} cost ${extension ? money(extension.priceAmountMinor) : 'nothing'} and should cost ${money(wanted)}`,
            );
        }
    }

    const lines = [...sold].map(([name, { plan, price }]) => {
        const apart = expected.has(name) ? `  (apart ${money(expected.get(name).sum)})` : '';
        const space = plan.storageBytes === null ? 'no limit' : `${Math.round(plan.storageBytes / 1024 ** 3)} GB`;
        return `${name.padEnd(20)}${money(price).padStart(8)}  ${space}${apart}`;
    });
    return { lines, problems };
}

// config: what GET /api/config answers.
export function checkPrices(config, rules = DEFAULT_RULES) {
    const onSale = config.planTiers.filter((plan) => plan.scope === 'EVENT' && plan.isPublic && plan.isAssignable);
    return config.eventTypes
        .filter(({ isEnabled }) => isEnabled)
        .map(({ eventTypeKey }) => ({
            type: eventTypeKey,
            ...checkType(
                onSale.filter((plan) => plan.eventTypeKey === eventTypeKey),
                rules,
            ),
        }));
}

export function readArguments(args) {
    const [server, ...flags] = args;
    if (!server || !URL.canParse(server)) throw new Error('Give the address of the server first.');
    const rules = { ...DEFAULT_RULES };
    for (let index = 0; index < flags.length; index += 2) {
        const name = flags[index].replace(/^--/, '');
        const percent = Number(flags[index + 1]);
        if (!(name in rules) || !Number.isInteger(percent) || percent < 0 || percent > 100) throw new Error(`Not understood: ${flags[index]}`);
        rules[name] = percent;
    }
    return { url: new URL('/api/config', server), rules };
}

async function main() {
    const { url, rules } = readArguments(process.argv.slice(2));
    const answer = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
    const types = checkPrices(await answer.json(), rules);
    for (const { type, lines, problems } of types) {
        print([`\n${type}`, ...lines.map((line) => `  ${line}`), ...problems.map((problem) => `  WRONG: ${problem}`)].join('\n'));
    }
    const wrong = types.reduce((count, { problems }) => count + problems.length, 0);
    print(wrong === 0 ? `\nAll prices of ${types.length} event types are right.` : `\n${wrong} wrong.`);
    process.exitCode = wrong === 0 && types.length > 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        await main();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
