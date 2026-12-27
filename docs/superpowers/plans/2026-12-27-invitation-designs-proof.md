# Invitation designs, part 2: the proof. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The circus's «Ο θίασός μας» is read from the designer's own files, drawn by the app with everything moving, and typed in by a host, on a page the owner and the designer open on their phones. The other parts wait for their yes.

**Architecture:** The designer's page is never run. `compileDesign` reads it in the browser (`DOMParser`, `css-tree`) into a *pack*: a strict JSON tree of allowed elements, style rules with every name prefixed, and picture numbers. React draws the pack, fills its places from the event's sections, and small runtime files start the movements. Texts are typed in through today's inline editing.

**Tech stack:** Next.js App Router, React 19, TypeScript, zod 4, css-tree 3.2.1 (new), next-intl, vitest with Testing Library, Storybook.

**Spec:** `docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md`. Read it first. How this part fits the others: `docs/superpowers/plans/2026-12-27-invitation-designs.md`. What the designer is promised: `docs/designs/guide.md`.

**Where the code below comes from:** all of it was built and run once as a throwaway on 27 December 2026, then removed. Every block is copied from the files that passed: 135 tests, types, lint, and the 28 checks of `check.cjs` in Chromium and WebKit. The full suite passed with it in place. Then Tasks 2 to 8 and 10 were followed literally on a clean tree, and every test run gave the result written here. Not tried yet: the app's production build with it (Task 10), and real phones (Task 13). If a step doesn't give the result it names, something on `staging` has changed since. Find out what before changing the code.

**Ground rules (from `CLAUDE.md`):**

- Work only in the worktree `C:\Users\User\WebstormProjects\storywall\.claude\worktrees\invitation-design-packs`, on branch `claude/invitation-design-packs`.
- No Jira ticket exists for this part. If the owner makes one, put its key in the branch name, the PR title and every commit.
- Stage files by name. Each commit message ends with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- Run `git checkout -- AGENTS.md` before each commit: a local dev run adds a block to it.
- No words a person reads go in before the owner has said yes to them in a popup (Task 3).
- Nothing is pushed before the owner says so (Task 12). Nothing is merged into `staging` before their yes on the phones and before the December release is on `main`.
- Commands are for Git Bash, run from the worktree.

**The owner's answers (popup, 27 December 2026):** install the packages (Task 1): yes. The words of Task 3: yes, all of them. The four sample names aren't a real family's: keep them. Push this branch with its temporary link (Task 12): yes, once every check passes. A pull request still needs its own yes.

## What this part leaves out

Real designs from admin, every other section, the curtain, letters, the game, the gift box, wishes, photos, `extras`, `plain`, contrast and size reports, storage, and the picker. The hint «Οι πρωταγωνιστές της ημέρας. Πατήστε τους!» shows but can't be typed in, because a section has no place to store it until part 3a, and the editor reaches it in part 7. The godparents show only names: the event stores no «η νονά», «ο νονός».

## File map

| File | Status | Job |
|---|---|---|
| `package.json`, `package-lock.json` | change | `css-tree` becomes a dependency of our own |
| `lib/designs/contract.ts` | new | Sections, places, elements and marks a design may use |
| `lib/designs/format.ts` | new | The pack's schema and `design.json`'s, with their types |
| `lib/designs/compile/problems.ts` | new | What can be wrong with a file, as codes |
| `lib/designs/compile/selectors.ts` | new | A designer's selector, held inside the design |
| `lib/designs/compile/declarations.ts` | new | One style at a time: allowed, changed or refused |
| `lib/designs/compile/styles.ts` | new | A stylesheet into rules and movements |
| `lib/designs/compile/page.ts` | new | The page's elements into the pack's tree |
| `lib/designs/compile/compileDesign.ts` | new | The files into a pack and its problems |
| `lib/designs/compile/measurePicture.ts` | new | A picture's size, from the browser |
| `lib/designs/compile/testDesign.ts` | new | Designs for tests |
| `lib/designs/styles.ts` | new | A pack's rules as CSS text, picture addresses as variables |
| `lib/designs/values.ts` | new | What each place shows |
| `lib/designs/textStyle.ts` | new | What the host chose for one text, as inline styles |
| `lib/designs/runtime/play.ts`, `stars.ts`, `watch.ts` | new | A tapped movement, the stars, and what starts by itself |
| `hooks/useDesignRuntime.ts`, `hooks/useNearScreen.ts` | new | The runtime on a page, and when a section's pictures load |
| `components/designs/DesignNode.tsx`, `DesignSection.tsx`, `DesignRoot.tsx`, `design.css` | new | Drawing |
| `components/designs/proof/*` | new, goes in part 6 | The proof's event, its story and its page |
| `app/(saveMyDate)/save-my-date/design-proof/page.tsx` | new, goes in part 6 | The page for phones. 404 on production |
| `public/design-proof/*` | new, becomes a test's in part 6 | The troupe, as the designer's kit will write it |
| `app/globals.css` | change | The app's hover leaves a design's buttons alone |
| `components/saveMyDate/editor/text/textEditing.css` | change | The editor's text outlines also count inside a design |
| `vercel.json` | change, taken back before the PR | One link for this branch |

---

### Task 1: The worktree's own packages, and the CSS reader

The worktree's `node_modules` is a link to another worktree's folder. Installing through it would change that session's packages.

**Files:**
- Modify: `package.json`, `package-lock.json`

- [ ] **Step 1: Ask the owner before installing**

In a popup: a full `npm ci` here takes about 1.1 GB of disk, and is needed because this branch adds a package. Go on only with a yes.

- [ ] **Step 2: Take in the latest `staging`**

```bash
git fetch origin && git merge --no-edit origin/staging
```

- [ ] **Step 3: Remove the link, never what it points to**

`rm -rf` on it would empty the other worktree's folder. `rmdir` removes only the link.

```bash
OTHER=$(readlink -f node_modules); echo "$OTHER"
cmd //c rmdir node_modules
ls "$OTHER/next/package.json"
```

Expected: the other worktree's path, then the same path with `/next/package.json`, so its files are still there. If the first line is this worktree's own path, `node_modules` isn't a link: skip this step.

- [ ] **Step 4: Install**

```bash
npm ci
npm install css-tree@3.2.1
npm install --save-dev @types/css-tree@3.2.0
git diff --stat
```

Expected: only `package.json` and `package-lock.json` changed, with `css-tree` under `dependencies`.

- [ ] **Step 5: Commit**

```bash
git checkout -- AGENTS.md
git add package.json package-lock.json
git commit -m "Add css-tree, which reads a designer's styles" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 2: The pack's format

**After the review:** `format.ts` and its test on the branch are stricter than the code below. They check the element each selector ends on, open quotes and brackets, `position`, `!important`, the number and depth of elements, blank words, and anything inside `img` or `br`. The branch is right.

**Files:**
- Create: `lib/designs/contract.ts`, `lib/designs/format.ts`
- Test: `lib/designs/format.test.ts`

- [ ] **Step 1: Write the failing test**

`lib/designs/format.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { type DesignPack, designPackSchema } from '@/lib/designs/format';

const words = { el: 'Λέξη', en: 'Word' };
const pack: DesignPack = {
    format: 1,
    name: 'Small',
    fonts: { title: 'Playpen Sans', body: 'Playpen Sans' },
    colors: { text: '#111111', primary: '#222222', secondary: '#333333', buttonBg: '#444444', buttonText: '#ffffff', page: '#eeeeee' },
    texts: { godparents: { heading: words } },
    labels: {},
    pictures: { 'p-00112233445566778899': { number: 1, width: 100, height: 200, alt: words } },
    sections: { godparents: { tag: 'section', classes: ['dz-sheet'], children: [{ tag: 'h2', marks: { text: 'heading' } }] } },
    rules: [{ selector: '.dz-sheet, h2:where(.dz)', style: [['background', 'var(--p1) center/cover']] }],
    movements: [{ name: 'dz-nod', steps: [{ at: 'from', style: [['rotate', '1deg']] }] }],
};
const takes = (change: object) => designPackSchema.safeParse({ ...pack, ...change }).success;

describe('designPackSchema', () => {
    it('takes a pack the compiler could make', () => {
        expect(takes({})).toBe(true);
    });

    it.each([
        ['color', 'red}body{display:none'],
        ['color', 'red</style><script>'],
        ['background', 'url(https://example.com)'],
        ['background', 'u\\72l(https://example.com)'],
        ['color;x', 'red'],
    ])('refuses the style %s: %s', (property, value) => {
        expect(takes({ rules: [{ selector: '.dz-a', style: [[property, value]] }] })).toBe(false);
    });

    it.each(['body', '.dz-a, body', '*', '.dz-a{}body'])('refuses the selector %s', (selector) => {
        expect(takes({ rules: [{ selector, style: [['color', 'red']] }] })).toBe(false);
    });

    it.each([
        ['an element that isn’t allowed', { sections: { godparents: { tag: 'script' } } }],
        ['a mark it doesn’t know', { sections: { godparents: { tag: 'div', marks: { fly: 'up' } } } }],
        ['raw HTML', { sections: { godparents: { tag: 'div', html: '<b>' } } }],
        ['a newer format', { format: 2 }],
        ['a field it doesn’t know', { script: 'alert(1)' }],
    ])('refuses %s', (_, change) => {
        expect(takes(change)).toBe(false);
    });
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run lib/designs/format.test.ts`
Expected: FAIL, `Failed to resolve import "@/lib/designs/format"`.

- [ ] **Step 3: Write what a design may hold**

`lib/designs/contract.ts`:

```ts
// What a design may hold: its sections, the places the app fills, the marks and the elements. The compiler checks a
// file against this list and the page draws from it, so both always agree (docs/designs/guide.md).

export const DESIGN_SECTIONS = ['parents', 'godparents'] as const;
export type DesignSectionName = (typeof DESIGN_SECTIONS)[number];

type SectionRule = {
    // The section's list, and the texts inside each of its items.
    list: string;
    must: readonly string[];
    may: readonly string[];
};

export const SECTION_RULES: Record<DesignSectionName, SectionRule> = {
    parents: { list: 'people', must: ['name'], may: ['label'] },
    godparents: { list: 'people', must: ['name'], may: [] },
};

export const HTML_TAGS = [
    'section',
    'div',
    'span',
    'p',
    'h1',
    'h2',
    'h3',
    'h4',
    'b',
    'strong',
    'i',
    'em',
    'small',
    'br',
    'ul',
    'ol',
    'li',
    'figure',
    'figcaption',
    'button',
    'img',
] as const;
export type DesignTag = (typeof HTML_TAGS)[number];

// Marks the designer writes. A style can pick an element by one of these, or by one the app sets.
export const DESIGN_MARKS = ['section', 'text', 'each', 'item', 'on-tap', 'on-seen', 'appear', 'burst', 'label', 'decor'] as const;
export type DesignMark = (typeof DESIGN_MARKS)[number];
export const APP_MARKS = ['data-play', 'data-seen'] as const;

export const isDesignMark = (name: string): name is DesignMark => (DESIGN_MARKS as readonly string[]).includes(name);
export const isDesignSection = (name: string): name is DesignSectionName => (DESIGN_SECTIONS as readonly string[]).includes(name);
export const isDesignTag = (name: string): name is DesignTag => (HTML_TAGS as readonly string[]).includes(name);

// The class a mark gives its element. A text loses every attribute but its class while the host types in it, so a
// design's styles look for the class, never the attribute.
export const markClass = (mark: string, value = '') => (value ? `dz_${mark}-${value}` : `dz_${mark}`);
```

- [ ] **Step 4: Write the schemas**

`lib/designs/format.ts`:

```ts
import { z } from 'zod';

import { DESIGN_MARKS, DESIGN_SECTIONS, HTML_TAGS } from '@/lib/designs/contract';

// A compiled design: what the page draws. It holds no HTML, no script and no address, only allowed elements, styles
// split into rules, and picture numbers (docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md).

export const DESIGN_FORMAT = 1;

const words = z.object({ el: z.string().min(1).max(500), en: z.string().min(1).max(500) }).strict();
export type DesignWords = z.infer<typeof words>;

const nameSchema = z.string().regex(/^[a-zA-Z][\w-]{0,60}$/);
const pictureIdSchema = z.string().regex(/^p-[0-9a-f]{20}$/);
const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i);
const classSchema = z.string().regex(/^dz-[\w-]{1,80}$/);

// No character that could end a rule or the style element, and no address. A picture is always var(--p1).
const cssValueSchema = z
    .string()
    .max(4000)
    .regex(/^[^<>{};@\\]*$/)
    .refine((value) => !/url\(|image-set|expression\(/i.test(value), 'Address in a style');
const cssPropertySchema = z.string().regex(/^(--[\w-]{1,60}|-?[a-z][a-z-]{1,60})$/);
// Property and value, in the order they were written: a later one wins.
export const declarationSchema = z.tuple([cssPropertySchema, cssValueSchema]);
const declarationsSchema = z.array(declarationSchema).max(200);
export type DesignDeclarations = z.infer<typeof declarationsSchema>;

// Selectors are parted by ", " and nothing else in them is. Each names something only a design has, so none can reach
// the rest of the app.
export const selectorSchema = z
    .string()
    .max(1000)
    .regex(/^[^<{};@\\/]*$/)
    .refine((all) => all.split(', ').every((one) => /[.#]dz[-)]/.test(one)), 'Selector outside the design');
const widthSchema = z
    .string()
    .max(120)
    .regex(/^[\w\s().:<>=-]*$/);

const ruleSchema = z
    .object({
        selector: selectorSchema,
        style: declarationsSchema,
        // Only while the page is this wide, only with a mouse, only with movement off.
        width: widthSchema.optional(),
        hover: z.literal(true).optional(),
        still: z.literal(true).optional(),
    })
    .strict();
export type DesignRule = z.infer<typeof ruleSchema>;

const movementSchema = z
    .object({
        name: classSchema,
        steps: z.array(z.object({ at: z.string().regex(/^[\d.%, a-z]{1,200}$/), style: declarationsSchema }).strict()).max(100),
    })
    .strict();
export type DesignMovement = z.infer<typeof movementSchema>;

export type DesignNode = {
    tag: (typeof HTML_TAGS)[number];
    classes?: string[];
    id?: string;
    style?: DesignDeclarations;
    marks?: Partial<Record<(typeof DESIGN_MARKS)[number], string>>;
    // An <img>'s picture.
    picture?: string;
    children?: DesignNode[];
};

const nodeSchema: z.ZodType<DesignNode> = z.lazy(() =>
    z
        .object({
            tag: z.enum(HTML_TAGS),
            classes: z.array(classSchema).max(30).optional(),
            id: classSchema.optional(),
            style: declarationsSchema.optional(),
            marks: z.partialRecord(z.enum(DESIGN_MARKS), z.union([z.literal(''), nameSchema])).optional(),
            picture: pictureIdSchema.optional(),
            children: z.array(nodeSchema).max(500).optional(),
        })
        .strict(),
);

const pictureSchema = z
    .object({
        // Its number in the styles: 12 is var(--p12).
        number: z.number().int().min(1).max(120),
        width: z.number().int().min(1).max(4096),
        height: z.number().int().min(1).max(4096),
        alt: words,
        // Drawn by the outer element's styles, so it loads with the page and not with a section.
        root: z.literal(true).optional(),
    })
    .strict();
export type DesignPicture = z.infer<typeof pictureSchema>;

export const designPackSchema = z
    .object({
        format: z.literal(DESIGN_FORMAT),
        name: z.string().min(1).max(80),
        fonts: z.object({ title: z.string().min(1).max(80), body: z.string().min(1).max(80) }).strict(),
        colors: z
            .object({
                text: colorSchema,
                primary: colorSchema,
                secondary: colorSchema,
                buttonBg: colorSchema,
                buttonText: colorSchema,
                page: colorSchema,
            })
            .strict(),
        texts: z.partialRecord(z.enum(DESIGN_SECTIONS), z.record(nameSchema, words)),
        labels: z.record(nameSchema, words),
        pictures: z.record(pictureIdSchema, pictureSchema),
        sections: z.partialRecord(z.enum(DESIGN_SECTIONS), nodeSchema),
        rules: z.array(ruleSchema).max(1500),
        movements: z.array(movementSchema).max(300),
    })
    .strict();
export type DesignPack = z.infer<typeof designPackSchema>;

// design.json, as the designer writes it. Names of fields the proof doesn't read yet are let through.
export const designFileSchema = z.object({
    format: z.literal(DESIGN_FORMAT),
    name: z.string().min(1).max(80),
    fonts: designPackSchema.shape.fonts,
    colors: designPackSchema.shape.colors,
    texts: designPackSchema.shape.texts,
    labels: z.record(nameSchema, words).default({}),
    pictures: z.record(z.string(), words),
});
export type DesignFile = z.infer<typeof designFileSchema>;
```

- [ ] **Step 5: Run it again**

Run: `npx vitest run lib/designs/format.test.ts`
Expected: PASS, 15 tests.

- [ ] **Step 6: Commit**

```bash
git add lib/designs/contract.ts lib/designs/format.ts lib/designs/format.test.ts
git commit -m "Say what an invitation design may hold" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 3: The troupe's files

**After the review:** `.sheet::before` starts at `-70px`, not `-62px`. The edge picture is see-through down to 68 px at its left end, so on a computer a strip of sky showed between the two sheets. The designer’s own page has the same strip.

They wait next to this plan, in `docs/superpowers/plans/2026-12-27-invitation-designs-proof/circus/`: 13 pictures (152 KB), `index.html` and `design.json`. `make-circus.cjs` there made them from the designer's page: it turns the page's lists of poses into `@keyframes` that move as before. It is kept for part 9 and isn't run here.

**Files:**
- Create: `public/design-proof/index.html`, `public/design-proof/design.json`, `public/design-proof/img/*.webp`

- [ ] **Step 1: Ask the owner about the words**

The page is only for them and the designer, but these are new words. Ask in a popup, showing the whole table.

| Where | Greek | English |
|---|---|---|
| Heading | Ο θίασός μας (the designer's) | Our troupe |
| Under it | Οι πρωταγωνιστές της ημέρας. Πατήστε τους! (the designer's) | The stars of the day. Tap them! |
| Heading over the godparents | Οι νονοί (the designer's) | Godparents |
| Tiger, for screen readers | Τίγρης, πηδάει | Tiger, jumps |
| Horse | Άλογο, σηκώνεται όρθιο | Horse, rears up |
| Elephant | Ελέφαντας, πηδάει | Elephant, jumps |
| Lion | Λιοντάρι, πετάει το καπέλο | Lion, tosses its hat |
| Pictures' descriptions | Μπάλα · Τύμπανο · Άκρη νερομπογιάς · Ελέφαντας · Καπέλο · Άλογο · Λιοντάρι · Βάθρο · Ουρά λιονταριού · Κεφάλι τίγρη · Σώμα τίγρη · Προβοσκίδα · Ζωγραφισμένο φόντο | Ball · Drum · Watercolour edge · Elephant · Hat · Horse · Lion · Podium · Lion's tail · Tiger's head · Tiger's body · Elephant's trunk · Painted background |

In the same popup, ask whether the sample's first names (Σταύρος, Σέβη, Ελένη, Νίκος, from the designer's page) belong to a real family. The page will be open to anyone with its link. If they do, use other names in `proofDocument.ts`, the tests, the stories and `check.cjs`.

If a word changes, change it in the `design.json` that Step 2 moves, and in the tests and stories below that name it.

- [ ] **Step 2: Move the files**

```bash
mkdir -p public
git mv docs/superpowers/plans/2026-12-27-invitation-designs-proof/circus public/design-proof
ls public/design-proof public/design-proof/img
```

Expected: `design.json`, `img`, `index.html`, and 13 `.webp` pictures in `img`.

- [ ] **Step 3: Commit**

```bash
git commit -m "Add the circus's troupe as a design's files" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 4: Reading styles

**After the review:** the branch is stricter than the code below here too. Words in variables, quotes and list marks, fonts named in the `font` shorthand, `@keyframes` inside `@media`, a picture as a cursor, and movements named in variables are now read or refused with the right reason.

What css-tree can't read comes back as a `Raw` node, and every reader below refuses those. So nothing is let through because it wasn't understood.

**Files:**
- Create: `lib/designs/compile/problems.ts`, `lib/designs/compile/selectors.ts`, `lib/designs/compile/declarations.ts`, `lib/designs/compile/styles.ts`
- Test: `lib/designs/compile/styles.test.ts`

- [ ] **Step 1: Write the failing test**

`lib/designs/compile/styles.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { problemList } from '@/lib/designs/compile/problems';
import { movementNames, readInlineStyle, readStyles } from '@/lib/designs/compile/styles';

function read(css: string) {
    const problems = problemList();
    const reader = { problems, pictures: new Map([['img/a.webp', 1]]), movements: movementNames(css) };
    return { ...readStyles(css, reader), problems: problems.all.map(({ code, detail }) => [code, detail]) };
}
const rulesOf = (css: string) => read(css).rules;
const problemsOf = (css: string) => read(css).problems;

describe('selectors', () => {
    it.each([
        ['h2', 'h2:where(.dz)'],
        ['*', '*:where(.dz)'],
        ['.card h2', '.dz-card h2:where(.dz)'],
        ['.card > .name::before', '.dz-card > .dz-name::before'],
        ['::before', ':where(.dz)::before'],
        [':root', '.dz_root'],
        ['body', 'div:where(.dz_root)'],
        ['html body .card', 'div:where(.dz_root) .dz-card'],
        ['[data-text="name"]', '.dz_text-name:where(.dz)'],
        ['.tiger[data-play="jump"] .head', '.dz-tiger[data-play="jump"] .dz-head'],
        ['.ring:has(.tiger[data-play="jump"])', '.dz-ring:has(.dz-tiger[data-play="jump"])'],
        ['.card:nth-child(2n+1):not(.big)', '.dz-card:nth-child(2n+1):not(.dz-big)'],
        ['.a, h2', '.dz-a, h2:where(.dz)'],
        ['.a:is(.b, h2), .c', '.dz-a:is(.dz-b,h2:where(.dz)), .dz-c'],
    ])('%s', (written, compiled) => {
        expect(rulesOf(`${written} { color: red }`)).toEqual([{ selector: compiled, style: [['color', 'red']] }]);
    });

    it.each([
        '.a:host',
        '.a::part(x)',
        '[class^="smd"]',
        '[data-testid="x"]',
        'body.dark',
        '.a:has(body.dark)',
        '.a || .b',
        '.card body',
        '[data-text="x, body, a"]',
        '.a\\,body',
        'svg|a',
        '.a[data-play="<"]',
    ])('refuses %s', (written) => {
        expect(problemsOf(`${written} { color: red }`).map(([code]) => code)).toContain('selector');
    });
});

describe('styles', () => {
    it.each([
        ['width: 50vw', 'width', '50cqw'],
        ['min-height: 100vh', 'min-height', 'calc(100*var(--dz-vh))'],
        ['font-size: clamp(34px, 8.4vw, 52px)', 'font-size', 'clamp(34px,8.4cqw,52px)'],
        ['background: url(img/a.webp) center / cover', 'background', 'var(--p1) center/cover'],
        ['--sheet: url("img/a.webp")', '--sheet', 'var(--p1)'],
        ['font: 17px/1.55 var(--body-font)', 'font', '17px/1.55 var(--body-font)'],
        ['content: ""', 'content', '""'],
    ])('%s', (written, property, value) => {
        expect(rulesOf(`.a { ${written} }`)).toEqual([{ selector: '.dz-a', style: [[property, value]] }]);
    });

    it('keeps when a rule counts', () => {
        const css =
            '@media (min-width: 600px) { .a { color: red } } @media (hover: hover) { .b { color: red } } @media (prefers-reduced-motion: reduce) { .c { color: red } }';
        const style = [['color', 'red']];
        expect(rulesOf(css)).toEqual([
            { selector: '.dz-a', style, width: '(min-width:600px)' },
            { selector: '.dz-b', style, hover: true },
            { selector: '.dz-c', style, still: true },
        ]);
    });

    it('names movements as the design’s own', () => {
        const { rules, movements } = read('@keyframes nod { from { rotate: 1deg } to { rotate: 2deg } } .a { animation: nod 1s, other 2s }');
        expect(movements.map(({ name }) => name)).toEqual(['dz-nod']);
        expect(rules[0].style).toEqual([['animation', 'dz-nod 1s,other 2s']]);
    });

    it.each([
        ['.a { position: fixed }', 'position', 'fixed'],
        ['.a { position: sticky }', 'position', 'sticky'],
        ['.a { position: var(--where) }', 'position', 'var(--where)'],
        ['.a { color: red !important }', 'important', 'color'],
        ['.a { background: url(https://example.com/a.png) }', 'address', 'https://example.com/a.png'],
        ['.a { background: url(data:image/png;base64,AA) }', 'address', 'data:image/png;base64,AA'],
        ['.a { background: image-set("a.png" 1x) }', 'value', 'image-set()'],
        ['.a { width: expression(alert(1)) }', 'value', 'expression()'],
        ['.a { font-family: Arial }', 'font', 'Arial'],
        ['.a { font: 12px Arial }', 'font', '12px Arial'],
        ['.a { content: "Hello" }', 'contentWords', 'Hello'],
        ['.a { content: attr(class) }', 'value', 'attr()'],
        ['.a { container-type: size }', 'property', 'container-type'],
        ['.a { --p1: red }', 'property', '--p1'],
        ['.a { --dz-vh: 9px }', 'property', '--dz-vh'],
        ['.a { .b { color: red } }', 'nested', '.b { color: red }'],
        ['.a { & .b { color: red } }', 'nested', '& .b{color:red}'],
        ['.a { color }', 'cssSyntax', 'color'],
        ['.a::after { content: ">" }', 'value', 'content: ">"'],
        ['.a { color: red; } } .b { color: red }', 'selector', '} .b'],
        ['@import url("https://example.com/a.css");', 'atRule', '@import'],
        ['@font-face { font-family: X; src: url(x.woff2) }', 'atRule', '@font-face'],
        ['@layer x { .a { color: red } }', 'atRule', '@layer'],
        ['@media print { .a { color: red } }', 'atRule', '@media print'],
    ])('refuses %s', (css, code, detail) => {
        expect(problemsOf(css)).toContainEqual([code, detail]);
    });
});

it('reads an element’s own style by the same rules', () => {
    const problems = problemList();
    const reader = { problems, pictures: new Map(), movements: new Set<string>() };
    expect(readInlineStyle('width: 50vw; position: fixed; } body { color: red', reader)).toEqual([['width', '50cqw']]);
    expect(problems.all.map(({ code }) => code)).toEqual(['position', 'nested']);
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run lib/designs/compile/styles.test.ts`
Expected: FAIL, `Failed to resolve import "@/lib/designs/compile/problems"`.

- [ ] **Step 3: Write the list of problems**

`lib/designs/compile/problems.ts`:

```ts
// What is wrong with a designer's file. A code and the detail it is about, never a sentence: admin words them.
export const PROBLEM_CODES = [
    'fileMissing',
    'designFile',
    'sectionUnknown',
    'sectionTwice',
    'outsideSection',
    'tag',
    'attribute',
    'mark',
    'looseText',
    'placeUnknown',
    'placeMissing',
    'placeNotEmpty',
    'headingWords',
    'list',
    'itemOnly',
    'tapButton',
    'buttonName',
    'label',
    'pictureMissing',
    'pictureWords',
    'pictureSize',
    'cssSyntax',
    'atRule',
    'nested',
    'selector',
    'property',
    'value',
    'important',
    'font',
    'position',
    'address',
    'unit',
    'contentWords',
    'tooBig',
] as const;
export type ProblemCode = (typeof PROBLEM_CODES)[number];

export type DesignProblem = { code: ProblemCode; section?: string; detail?: string };

export type ProblemList = {
    readonly all: DesignProblem[];
    add: (code: ProblemCode, detail?: string, section?: string) => void;
};

// The same problem is listed once, however many times the file has it.
export function problemList(): ProblemList {
    const all: DesignProblem[] = [];
    const seen = new Set<string>();
    return {
        all,
        add: (code, detail, section) => {
            const key = [code, section, detail].join('\n');
            if (seen.has(key)) return;
            seen.add(key);
            all.push({ code, ...(section && { section }), ...(detail && { detail }) });
        },
    };
}
```

- [ ] **Step 4: Write the selectors**

A part of a selector that names no class only matches elements marked `dz`, through `:where()`, which adds no strength. `[data-text="name"]` becomes a class, because a text loses its attributes while the host types in it.

`lib/designs/compile/selectors.ts`:

```ts
import { type CssNode, generate, type Selector } from 'css-tree';

import type { ProblemList } from '@/lib/designs/compile/problems';
import { APP_MARKS, isDesignMark, markClass } from '@/lib/designs/contract';

// A designer's selector as the page uses it. Names get the design's own prefix, and a part without a name only
// matches the design's elements, so its styles can't reach the app. :where() adds no strength.

const ROOT = '.dz_root';
const WITH_LIST = new Set(['has', 'is', 'where', 'not']);
const PLAIN = new Set([
    'first-child',
    'last-child',
    'only-child',
    'nth-child',
    'nth-last-child',
    'first-of-type',
    'last-of-type',
    'nth-of-type',
    'nth-last-of-type',
    'only-of-type',
    'empty',
    'hover',
    'active',
    'focus',
    'focus-visible',
    'focus-within',
]);
const PSEUDO_ELEMENTS = new Set(['before', 'after']);
// Anything else in a name (a comma, a space, a backslash) could turn one selector into two.
const NAME = /^[\w-]{1,60}$/;
const TYPE = /^(\*|[a-z][a-z0-9]*)$/i;

type Part = { text: string; root: boolean };

function attribute(node: Extract<CssNode, { type: 'AttributeSelector' }>, problems: ProblemList): string | null {
    const name = node.name.name;
    const value = node.value && (node.value.type === 'String' ? node.value.value : node.value.name);
    if ((APP_MARKS as readonly string[]).includes(name) && (!node.matcher || node.matcher === '=')) return generate(node);
    const mark = name.replace(/^data-/, '');
    if (name.startsWith('data-') && isDesignMark(mark) && (!node.matcher || (node.matcher === '=' && NAME.test(value ?? ''))))
        return `.${markClass(mark, value ?? '')}`;
    problems.add('selector', generate(node));
    return null;
}

// One element's part of a selector: h2, .card[data-seen], :root.
function compound(nodes: CssNode[], problems: ProblemList): Part | null {
    let type = '';
    let root = false;
    let named = false;
    let pseudoElement = '';
    let rest = '';
    const refuse = (node: CssNode) => {
        problems.add('selector', generate(node));
        return null;
    };
    for (const node of nodes) {
        switch (node.type) {
            case 'TypeSelector':
                if (!TYPE.test(node.name)) return refuse(node);
                if (node.name === 'html' || node.name === 'body') {
                    root = true;
                    // As strong as the element's name was.
                    type = 'div:where(.dz_root)';
                } else type = node.name;
                break;
            case 'ClassSelector':
            case 'IdSelector':
                if (!NAME.test(node.name)) return refuse(node);
                named = true;
                rest += `${node.type === 'ClassSelector' ? '.' : '#'}dz-${node.name}`;
                break;
            case 'AttributeSelector': {
                const text = attribute(node, problems);
                if (text === null) return null;
                rest += text;
                break;
            }
            case 'PseudoClassSelector':
                if (node.name === 'root') {
                    root = true;
                    rest += ROOT;
                } else if (WITH_LIST.has(node.name) && node.children) {
                    const inner = node.children.toArray().map((list) => selectorList(list, problems));
                    if (inner.some((text) => text === null)) return null;
                    rest += `:${node.name}(${inner.join().replaceAll(', ', ',')})`;
                } else if (PLAIN.has(node.name)) rest += generate(node);
                else return refuse(node);
                break;
            case 'PseudoElementSelector':
                if (!PSEUDO_ELEMENTS.has(node.name)) return refuse(node);
                pseudoElement = generate(node);
                break;
            default:
                return refuse(node);
        }
    }
    if (root && named) {
        // <html> and <body> aren't in the pack, so neither are their classes.
        problems.add('selector', nodes.map((node) => generate(node)).join(''));
        return null;
    }
    const where = root || named ? '' : ':where(.dz)';
    return { text: `${type}${rest}${where}${pseudoElement}`, root };
}

function oneSelector(selector: Selector, problems: ProblemList): string | null {
    const parts: Part[] = [];
    const joins: string[] = [];
    let current: CssNode[] = [];
    const close = () => {
        const part = compound(current, problems);
        current = [];
        if (part) parts.push(part);
        return part !== null;
    };
    for (const node of selector.children.toArray()) {
        if (node.type !== 'Combinator') {
            current.push(node);
            continue;
        }
        // ":has(> img)" starts with a join.
        if (current.length === 0 && parts.length === 0) parts.push({ text: '', root: false });
        else if (!close()) return null;
        joins.push(node.name.trim() ? ` ${node.name} ` : ' ');
    }
    if (!close()) return null;
    // "html body .card": both names are the same element here, so only the last one stays.
    const from = parts.findLastIndex((part) => part.root);
    const first = Math.max(from, 0);
    if (from > 0 && !parts.slice(0, from).every((part) => part.root)) {
        problems.add('selector', generate(selector));
        return null;
    }
    return parts
        .slice(first)
        .reduce((text, part, index) => (index === 0 ? part.text : text + joins[first + index - 1] + part.text), '')
        .trim();
}

export function selectorList(node: CssNode, problems: ProblemList): string | null {
    if (node.type !== 'SelectorList') {
        problems.add('selector', generate(node));
        return null;
    }
    const all = node.children.toArray().map((selector) => (selector.type === 'Selector' ? oneSelector(selector, problems) : null));
    return all.includes(null) ? null : all.join(', ');
}

// Whether a rule is about the design's outer element itself.
export const isRootSelector = (selector: string) => selector.split(', ').some((one) => one === ROOT || one === 'div:where(.dz_root)');
```

- [ ] **Step 5: Write one style at a time**

`lib/designs/compile/declarations.ts`:

```ts
import { type CssNode, type Declaration, type DeclarationList, generate, List, walk } from 'css-tree';

import type { ProblemList } from '@/lib/designs/compile/problems';
import { declarationSchema, type DesignDeclarations } from '@/lib/designs/format';

export type StyleReader = {
    problems: ProblemList;
    // A picture's number by its place in the file, "img/tiger.webp".
    pictures: ReadonlyMap<string, number>;
    movements: ReadonlySet<string>;
};

const FUNCTIONS = new Set(
    (
        'var calc min max clamp abs sin cos tan rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix ' +
        'linear-gradient radial-gradient conic-gradient repeating-linear-gradient repeating-radial-gradient repeating-conic-gradient ' +
        'translate translatex translatey translatez translate3d rotate rotatex rotatey rotatez rotate3d scale scalex scaley scalez scale3d skew skewx skewy matrix matrix3d perspective ' +
        'cubic-bezier steps linear blur brightness contrast drop-shadow grayscale hue-rotate invert opacity saturate sepia ' +
        'circle ellipse inset polygon path rect xywh minmax repeat fit-content counter counters'
    ).split(' '),
);
// The design may not change what its container measures, leave the page's flow for good, or run anything.
const REFUSED = /^(container|container-.*|view-transition-.*|anchor-.*|position-.*|all|behavior|-moz-binding|-webkit-user-modify)$/;
const UNITS = new Set('px em rem ch ex lh rlh cap ic deg rad grad turn s ms fr % vw vh svh lvh dvh cqw cqi'.split(' '));
const WIDTH_UNITS = new Set(['vw']);
const HEIGHT_UNITS = new Set(['vh', 'svh', 'lvh', 'dvh']);
const POSITIONS = new Set(['static', 'relative', 'absolute']);
const FONT_WORDS = /^var\(--(title|body)-font\)$/;

function fontProblem(property: string, value: string) {
    if (property === 'font-family') return !FONT_WORDS.test(value) && value !== 'inherit';
    return property === 'font' && value !== 'inherit' && !/\s?var\(--(title|body)-font\)$/.test(value);
}

const listOf = (...nodes: CssNode[]) => new List<CssNode>().fromArray(nodes);

// Changes one value in place, and says whether it may stay.
function readValue(property: string, value: CssNode, { problems, pictures, movements }: StyleReader): boolean {
    let fine = true;
    const refuse = (code: Parameters<ProblemList['add']>[0], detail: string) => {
        problems.add(code, detail);
        fine = false;
    };
    walk(value, (node, item, list) => {
        if (node.type === 'Raw') refuse('value', `${property}: ${node.value}`);
        if (node.type === 'Function' && !FUNCTIONS.has(node.name.toLowerCase())) refuse('value', `${node.name}()`);
        if (node.type === 'Url') {
            const number = pictures.get(node.value);
            if (!number) refuse('address', node.value);
            else if (list)
                list.replace(
                    item,
                    list.createItem({ type: 'Function', name: 'var', children: listOf({ type: 'Identifier', name: `--p${number}` }) }),
                );
        }
        if (node.type === 'Dimension') {
            const unit = node.unit.toLowerCase();
            if (!UNITS.has(unit)) refuse('unit', `${node.value}${node.unit}`);
            // The page is as wide as its container, never as the window: admin draws a phone inside a computer's page.
            if (WIDTH_UNITS.has(unit)) node.unit = 'cqw';
            if (HEIGHT_UNITS.has(unit) && list) {
                const amount: CssNode = { type: 'Number', value: node.value };
                const height: CssNode = { type: 'Function', name: 'var', children: listOf({ type: 'Identifier', name: '--dz-vh' }) };
                list.replace(
                    item,
                    list.createItem({ type: 'Function', name: 'calc', children: listOf(amount, { type: 'Operator', value: '*' }, height) }),
                );
            }
        }
        if (node.type === 'Identifier' && /^animation(-name)?$/.test(property) && movements.has(node.name)) node.name = `dz-${node.name}`;
        if (node.type === 'String' && property === 'content' && /[\p{L}\p{N}]/u.test(node.value)) refuse('contentWords', node.value);
    });
    return fine;
}

function readDeclaration(node: Declaration, reader: StyleReader): DesignDeclarations[number] | null {
    const { problems } = reader;
    const custom = node.property.startsWith('--');
    const property = custom ? node.property : node.property.toLowerCase();
    if (node.important) {
        problems.add('important', property);
        return null;
    }
    if (REFUSED.test(property) || /^--(dz-|p\d)/.test(property)) {
        problems.add('property', property);
        return null;
    }
    if (!readValue(property, node.value, reader)) return null;
    const value = generate(node.value).trim();
    if (property === 'position' && !POSITIONS.has(value)) {
        problems.add('position', value);
        return null;
    }
    if (fontProblem(property, value)) {
        problems.add('font', value);
        return null;
    }
    // The pack's own check, said here so the report names the line and not only the pack.
    if (!declarationSchema.safeParse([property, value]).success) {
        problems.add('value', `${property}: ${value.slice(0, 80)}`);
        return null;
    }
    return [property, value];
}

export function readDeclarations(list: DeclarationList | { children: DeclarationList['children'] }, reader: StyleReader): DesignDeclarations {
    const out: DesignDeclarations = [];
    for (const node of list.children.toArray()) {
        if (node.type === 'Declaration') {
            const read = readDeclaration(node, reader);
            if (read) out.push(read);
            continue;
        }
        // css-tree keeps what it can't read as it was written.
        const text = generate(node);
        reader.problems.add(text.includes('{') ? 'nested' : 'cssSyntax', text.slice(0, 80));
    }
    return out;
}
```

- [ ] **Step 6: Write the stylesheet**

`lib/designs/compile/styles.ts`:

```ts
import { type Atrule, type CssNode, generate, parse, walk } from 'css-tree';

import { readDeclarations, type StyleReader } from '@/lib/designs/compile/declarations';
import { isRootSelector, selectorList } from '@/lib/designs/compile/selectors';
import { type DesignDeclarations, type DesignMovement, type DesignRule, selectorSchema } from '@/lib/designs/format';

type Conditions = Pick<DesignRule, 'width' | 'hover' | 'still'>;

export type ReadStyles = { rules: DesignRule[]; movements: DesignMovement[] };

// What can't be read comes back as a Raw node, which every reader below refuses.
const parseCss = (css: string, context: string) => parse(css, { context, parseCustomProperty: true });

export function movementNames(css: string): Set<string> {
    const names = new Set<string>();
    walk(parse(css), (node) => {
        if (node.type === 'Atrule' && node.name.toLowerCase() === 'keyframes' && node.prelude) names.add(generate(node.prelude));
    });
    return names;
}

function readMovement(node: Atrule, reader: StyleReader): DesignMovement | null {
    const name = node.prelude && generate(node.prelude);
    if (!name || !/^[a-zA-Z][\w-]*$/.test(name) || !node.block) {
        reader.problems.add('atRule', `@keyframes ${name ?? ''}`);
        return null;
    }
    const steps = node.block.children
        .toArray()
        .flatMap((rule) => (rule.type === 'Rule' ? [{ at: generate(rule.prelude).toLowerCase(), style: readDeclarations(rule.block, reader) }] : []));
    return { name: `dz-${name}`, steps };
}

// "@media (max-width: 600px)" measures the page's own box, "(prefers-reduced-motion: reduce)" follows the app's own
// still state, and "(hover: hover)" stays as it is.
function readConditions(node: Atrule, reader: StyleReader): Conditions | null {
    const query = node.prelude ? generate(node.prelude) : '';
    if (query === '(hover:hover)') return { hover: true };
    if (query === '(prefers-reduced-motion:reduce)') return { still: true };
    if (/^\((min-|max-)?width[:<>=][^()]*\)(and\((min-|max-)?width[:<>=][^()]*\))*$/.test(query.replace(/\s/g, ''))) return { width: query };
    reader.problems.add('atRule', `@media ${query}`);
    return null;
}

function readRules(nodes: CssNode[], conditions: Conditions, reader: StyleReader, out: ReadStyles) {
    for (const node of nodes) {
        if (node.type === 'Comment') continue;
        if (node.type === 'Rule') {
            const selector = selectorList(node.prelude, reader.problems);
            const style = readDeclarations(node.block, reader);
            if (selector && !selectorSchema.safeParse(selector).success) reader.problems.add('selector', selector.slice(0, 80));
            else if (selector && style.length) out.rules.push({ selector, style, ...conditions });
            continue;
        }
        if (node.type !== 'Atrule') {
            reader.problems.add('cssSyntax', generate(node).slice(0, 80));
            continue;
        }
        const name = node.name.toLowerCase();
        if (name === 'keyframes') {
            const movement = readMovement(node, reader);
            if (movement) out.movements.push(movement);
        } else if (name === 'media' && node.block && Object.keys(conditions).length === 0) {
            const inner = readConditions(node, reader);
            if (inner) readRules(node.block.children.toArray(), inner, reader, out);
        } else reader.problems.add('atRule', `@${node.name}`);
    }
}

export function readStyles(css: string, reader: StyleReader): ReadStyles {
    const out: ReadStyles = { rules: [], movements: [] };
    const sheet = parseCss(css, 'stylesheet');
    if (sheet.type === 'StyleSheet') readRules(sheet.children.toArray(), {}, reader, out);
    return out;
}

// An element's own style="…".
export function readInlineStyle(css: string, reader: StyleReader): DesignDeclarations {
    const list = parseCss(css, 'declarationList');
    return list.type === 'DeclarationList' ? readDeclarations(list, reader) : [];
}

// The pictures the outer element draws, which load with the page.
export function rootPictures(rules: readonly DesignRule[]): Set<number> {
    const text = rules
        .filter((rule) => isRootSelector(rule.selector))
        .flatMap((rule) => rule.style.map(([, value]) => value))
        .join(' ');
    return new Set([...text.matchAll(/var\(--p(\d+)\)/g)].map((match) => Number(match[1])));
}
```

- [ ] **Step 7: Run it again**

Run: `npx vitest run lib/designs/compile/styles.test.ts`
Expected: PASS, 60 tests.

- [ ] **Step 8: Commit**

```bash
git add lib/designs/compile/problems.ts lib/designs/compile/selectors.ts lib/designs/compile/declarations.ts lib/designs/compile/styles.ts lib/designs/compile/styles.test.ts
git commit -m "Read a design's styles and hold them inside the design" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 5: Reading the page

**After the review:** the branch reports what the code below left out in silence: elements inside a text place, signs such as ♥, links and `.css` files, anything on `html` and `body`, and a look without its Must place. A space between two elements is kept as `space` on the second one. `rem` and `-webkit-text-fill-color` are refused.

**Files:**
- Create: `lib/designs/compile/page.ts`, `lib/designs/compile/compileDesign.ts`, `lib/designs/compile/measurePicture.ts`, `lib/designs/compile/testDesign.ts`
- Test: `lib/designs/compile/compileDesign.test.ts`

- [ ] **Step 1: Write the designs tests use**

`lib/designs/compile/testDesign.ts`:

```ts
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { compileDesign, type DesignFiles } from '@/lib/designs/compile/compileDesign';

// For tests: the circus's troupe from public/design-proof, and small designs made of a page and its styles.

const FOLDER = join(process.cwd(), 'public/design-proof');
const bytes = (text: string) => new TextEncoder().encode(text) as Uint8Array<ArrayBuffer>;
const file = (path: string) => new Uint8Array(readFileSync(join(FOLDER, path)));

export const measure = async () => ({ width: 100, height: 200 });

export function circusFiles(): Map<string, Uint8Array<ArrayBuffer>> {
    const pictures = readdirSync(join(FOLDER, 'img')).map((name) => `img/${name}`);
    return new Map(['index.html', 'design.json', ...pictures].map((path) => [path, file(path)]));
}

export const PLAIN_SECTION =
    '<section data-section="godparents"><h2 data-text="heading"></h2><div data-each="people"><p data-item><b data-text="name"></b></p></div></section>';

const words = { el: 'Λέξη', en: 'Word' };

export function smallDesign({
    css = '',
    body = PLAIN_SECTION,
    head = '',
    json = {},
}: { css?: string; body?: string; head?: string; json?: object } = {}): DesignFiles {
    const design = {
        format: 1,
        name: 'Small',
        fonts: { title: 'Playpen Sans', body: 'Playpen Sans' },
        colors: { text: '#111111', primary: '#222222', secondary: '#333333', buttonBg: '#444444', buttonText: '#ffffff', page: '#eeeeee' },
        texts: { parents: { heading: words, hint: words }, godparents: { heading: words } },
        labels: { tiger: words },
        pictures: { 'img/a.webp': words },
        ...json,
    };
    return new Map([
        ['index.html', bytes(`<!doctype html><html><head>${head}<style>${css}</style></head><body>${body}</body></html>`)],
        ['design.json', bytes(JSON.stringify(design))],
        ['img/a.webp', bytes('a picture')],
    ]);
}

export const compileSmall = (design: Parameters<typeof smallDesign>[0]) => compileDesign(smallDesign(design), { measure });
```

- [ ] **Step 2: Write the failing test**

`lib/designs/compile/compileDesign.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure, PLAIN_SECTION } from '@/lib/designs/compile/testDesign';

const section = (inside: string) => PLAIN_SECTION.replace('</section>', `${inside}</section>`);
const problemsOf = async (design: Parameters<typeof compileSmall>[0]) =>
    (await compileSmall(design)).problems.map(({ code, detail }) => [code, detail]);

describe('the circus', () => {
    it('compiles without a problem', async () => {
        const { pack, problems, files } = await compileDesign(circusFiles(), { measure });
        expect(problems).toEqual([]);
        expect(Object.keys(pack?.sections ?? {})).toEqual(['parents', 'godparents']);
        expect(Object.keys(pack?.pictures ?? {})).toHaveLength(13);
        expect(Object.values(files)).toContain('img/tiger.webp');
        expect(JSON.stringify(pack)).not.toMatch(/url\(|https?:|<|javascript/i);
    });

    it('gives the same pack every time', async () => {
        const [one, two] = await Promise.all([compileDesign(circusFiles(), { measure }), compileDesign(circusFiles(), { measure })]);
        expect(one).toEqual(two);
    });
});

describe('elements', () => {
    it.each([
        [{ body: section('<script>alert(1)</script>') }, 'tag', 'script'],
        [{ head: '<script src="https://example.com/x.js"></script>' }, 'tag', 'script'],
        [{ body: section('<iframe src="https://example.com"></iframe>') }, 'tag', 'iframe'],
        [{ body: section('<a href="https://example.com"></a>') }, 'tag', 'a'],
        [{ body: section('<form></form>') }, 'tag', 'form'],
        [{ body: section('<svg onload="alert(1)"></svg>') }, 'tag', 'svg'],
        [{ body: section('<img src="img/a.webp" onerror="alert(1)">') }, 'attribute', 'onerror (img)'],
        [{ body: section('<div onclick="alert(1)"></div>') }, 'attribute', 'onclick (div)'],
        [{ body: section('<img src="https://example.com/a.png">') }, 'pictureMissing', 'https://example.com/a.png'],
        [{ body: section('<img srcset="https://example.com/a.png 2x" src="img/a.webp">') }, 'attribute', 'srcset (img)'],
        [{ body: section('<div style="position: fixed"></div>') }, 'position', 'fixed'],
        [{ body: section('<p>Hello</p>') }, 'looseText', 'Hello'],
        [{ body: section('<p data-text="nothing"></p>') }, 'placeUnknown', 'nothing'],
        [{ body: section('<div data-on-tap="jump"></div>') }, 'tapButton', 'div'],
        [{ body: section('<button></button>') }, 'buttonName', 'button'],
        [{ body: section('<button data-label="horse"></button>') }, 'label', 'horse'],
        [{ body: section('<div data-scroll></div>') }, 'mark', 'data-scroll'],
        [{ body: section('<div id="a b"></div>') }, 'attribute', 'id="a b"'],
        [{ body: '<div></div>' }, 'outsideSection', 'div'],
        [{ body: '<section data-section="party"></section>' }, 'sectionUnknown', 'party'],
        [{ body: PLAIN_SECTION + PLAIN_SECTION }, 'sectionTwice', 'godparents'],
        [{ body: '<section data-section="godparents"></section>' }, 'placeMissing', 'name'],
        [{ json: { texts: {} } }, 'headingWords', 'heading'],
        [{ json: { pictures: {} } }, 'pictureWords', 'img/a.webp'],
        [{ json: { colors: {} } }, 'designFile', 'colors.text'],
    ])('refuses %j', async (design, code, detail) => {
        expect(await problemsOf(design)).toContainEqual([code, detail]);
    });

    it('leaves out the designer’s own checker', async () => {
        expect((await compileSmall({ body: `${PLAIN_SECTION}<script src="design-kit.js"></script>` })).problems).toEqual([]);
    });

    it('says which file is missing', async () => {
        const { problems } = await compileDesign(new Map(), { measure });
        expect(problems).toEqual([
            { code: 'fileMissing', detail: 'index.html' },
            { code: 'fileMissing', detail: 'design.json' },
        ]);
    });
});
```

- [ ] **Step 3: Run it**

Run: `npx vitest run lib/designs/compile/compileDesign.test.ts`
Expected: FAIL, `Failed to resolve import "@/lib/designs/compile/compileDesign"`.

- [ ] **Step 4: Write the elements**

`lib/designs/compile/page.ts`:

```ts
import type { StyleReader } from '@/lib/designs/compile/declarations';
import { readInlineStyle } from '@/lib/designs/compile/styles';
import { type DesignSectionName, isDesignMark, isDesignSection, isDesignTag, markClass, SECTION_RULES } from '@/lib/designs/contract';
import type { DesignFile, DesignNode } from '@/lib/designs/format';

type PageReader = StyleReader & {
    design: DesignFile;
    // A picture's id by its place in the file.
    pictureIds: ReadonlyMap<string, string>;
};

const NAME = /^[a-zA-Z][\w-]{0,60}$/;
const HAS_LETTERS = /[\p{L}\p{N}]/u;

// Reads one section's elements into the pack's own tree. Whatever isn't on the lists is left out and reported.
function readSection(section: DesignSectionName, element: Element, reader: PageReader): DesignNode | null {
    const { problems, design, pictureIds } = reader;
    const rule = SECTION_RULES[section];
    const own = Object.keys(design.texts[section] ?? {});
    const placed = new Set<string>();
    const add: typeof problems.add = (code, detail) => problems.add(code, detail, section);

    const readPlace = (place: string, inItem: boolean) => {
        const known = inItem ? [...rule.must, ...rule.may] : own;
        if (place === 'heading' && !own.includes(place)) return add('headingWords', place);
        if (!known.includes(place)) return add('placeUnknown', place);
        placed.add(place);
    };

    const readMarks = (source: Element, node: DesignNode) => {
        const classes: string[] = [];
        const marks: NonNullable<DesignNode['marks']> = {};
        for (const { name, value } of [...source.attributes]) {
            if (name === 'class')
                classes.push(
                    ...value
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((one) => `dz-${one}`),
                );
            else if (name === 'id') {
                if (NAME.test(value)) node.id = `dz-${value}`;
                else add('attribute', `id="${value}"`);
            } else if (name === 'style') node.style = readInlineStyle(value, reader);
            else if (name === 'src' && node.tag === 'img') {
                const id = pictureIds.get(value);
                if (id) node.picture = id;
                else add('pictureMissing', value);
            } else if (name.startsWith('data-') && isDesignMark(name.slice(5))) {
                const mark = name.slice(5) as keyof typeof marks;
                if (value && !NAME.test(value)) add('mark', `${name}="${value}"`);
                else {
                    marks[mark] = value;
                    classes.push(markClass(mark), ...(value ? [markClass(mark, value)] : []));
                }
            } else if (name.startsWith('data-')) add('mark', name);
            else add('attribute', `${name} (${node.tag})`);
        }
        const bad = classes.filter((one) => !/^dz[-_][\w-]{1,80}$/.test(one));
        bad.forEach((one) => add('attribute', one.slice(3)));
        if (classes.length) node.classes = classes.filter((one) => !bad.includes(one));
        if (Object.keys(marks).length) node.marks = marks;
        return marks;
    };

    const read = (source: Element, inItem: boolean): DesignNode | null => {
        const tag = source.tagName.toLowerCase();
        if (!isDesignTag(tag) || (tag === 'section' && source !== element)) {
            add('tag', tag);
            return null;
        }
        const node: DesignNode = { tag };
        const marks = readMarks(source, node);
        const insideItem = inItem || marks.item !== undefined;

        if (marks.text !== undefined) {
            readPlace(marks.text, insideItem);
            if (source.childNodes.length > 0 && HAS_LETTERS.test(source.textContent ?? '')) add('placeNotEmpty', marks.text);
            return node;
        }
        if (tag === 'img' && !node.picture && !source.hasAttribute('src')) add('pictureMissing', '<img>');
        if (marks.each !== undefined && marks.each !== rule.list) add('list', marks.each);
        if (marks['on-tap'] !== undefined && tag !== 'button') add('tapButton', tag);
        if (tag === 'button' && !marks.label && !source.querySelector('[data-text]')) add('buttonName', source.className || tag);
        if (marks.label && !design.labels[marks.label]) add('label', marks.label);

        const children: DesignNode[] = [];
        for (const child of [...source.childNodes]) {
            if (child.nodeType === 3) {
                if (HAS_LETTERS.test(child.textContent ?? '')) add('looseText', child.textContent?.trim().slice(0, 40));
            } else if (child.nodeType === 1) {
                if (marks.each !== undefined && !(child as Element).hasAttribute('data-item')) add('itemOnly', marks.each);
                const next = read(child as Element, insideItem);
                if (next) children.push(next);
            }
        }
        if (children.length) node.children = children;
        return node;
    };

    const node = read(element, false);
    if (!element.querySelector(`[data-each="${rule.list}"]`)) add('list', rule.list);
    for (const place of rule.must) if (!placed.has(place)) add('placeMissing', place);
    return node;
}

export function readPage(body: Element, reader: PageReader): Partial<Record<DesignSectionName, DesignNode>> {
    const sections: Partial<Record<DesignSectionName, DesignNode>> = {};
    for (const element of [...body.children]) {
        const name = element.getAttribute('data-section') ?? '';
        if (element.tagName !== 'SECTION') reader.problems.add('outsideSection', element.tagName.toLowerCase());
        else if (!isDesignSection(name)) reader.problems.add('sectionUnknown', name || '<section>');
        else if (sections[name]) reader.problems.add('sectionTwice', name);
        else {
            const node = readSection(name, element, reader);
            if (node) sections[name] = node;
        }
    }
    return sections;
}
```

- [ ] **Step 5: Write the whole compiler**

`lib/designs/compile/compileDesign.ts`:

```ts
import type { StyleReader } from '@/lib/designs/compile/declarations';
import { readPage } from '@/lib/designs/compile/page';
import { type DesignProblem, problemList } from '@/lib/designs/compile/problems';
import { movementNames, readStyles, rootPictures } from '@/lib/designs/compile/styles';
import { DESIGN_FORMAT, designFileSchema, type DesignPack, designPackSchema } from '@/lib/designs/format';

export type DesignFiles = ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
export type PictureSize = { width: number; height: number };

type CompileOptions = {
    // How big a picture is. The browser decodes it; a test says it.
    measure: (bytes: Uint8Array<ArrayBuffer>, path: string) => Promise<PictureSize>;
};

export type CompiledDesign = {
    // None while something is wrong.
    pack: DesignPack | null;
    problems: DesignProblem[];
    // Each picture's place in the file, by its id in the pack.
    files: Record<string, string>;
};

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

// The same picture has the same id in every version of a design.
async function pictureId(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return `p-${[...hash.slice(0, 10)].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

function readJson(bytes: Uint8Array): unknown {
    try {
        return JSON.parse(decode(bytes));
    } catch {
        return null;
    }
}

// Turns a designer's files into a pack the page can draw. It reads them and never runs them: the page goes through
// DOMParser, which loads and executes nothing.
export async function compileDesign(files: DesignFiles, { measure }: CompileOptions): Promise<CompiledDesign> {
    const problems = problemList();
    const page = files.get('index.html');
    const json = files.get('design.json');
    if (!page) problems.add('fileMissing', 'index.html');
    if (!json) problems.add('fileMissing', 'design.json');
    if (!page || !json) return { pack: null, problems: problems.all, files: {} };

    const parsed = designFileSchema.safeParse(readJson(json));
    if (!parsed.success) {
        parsed.error.issues.forEach((issue) => problems.add('designFile', issue.path.join('.')));
        return { pack: null, problems: problems.all, files: {} };
    }
    const design = parsed.data;

    // Pictures
    const pictures: DesignPack['pictures'] = {};
    const pictureIds = new Map<string, string>();
    const numbers = new Map<string, number>();
    const paths = [...files.keys()].filter((path) => path.startsWith('img/')).sort();
    const measured = await Promise.all(
        paths.map(async (path) => {
            const bytes = files.get(path)!;
            const [id, size] = await Promise.all([pictureId(bytes), measure(bytes, path).catch(() => null)]);
            return { path, id, size };
        }),
    );
    for (const { path, id, size } of measured) {
        const alt = design.pictures[path];
        if (!alt) problems.add('pictureWords', path);
        if (!size || size.width > 4096 || size.height > 4096) problems.add('pictureSize', path);
        if (!alt || !size) continue;
        pictureIds.set(path, id);
        // Two copies of one picture share a number.
        pictures[id] ??= { number: Object.keys(pictures).length + 1, width: size.width, height: size.height, alt };
        numbers.set(path, pictures[id].number);
    }

    // Styles and elements
    const document = new DOMParser().parseFromString(decode(page), 'text/html');
    const styleElements = [...document.querySelectorAll('style')];
    const css = styleElements.map((element) => element.textContent ?? '').join('\n');
    styleElements.forEach((element) => element.remove());
    // design-kit.js is the designer's own checker: left out, like any script.
    document.querySelectorAll('script[src="design-kit.js"]').forEach((element) => element.remove());
    document
        .querySelectorAll('head script, head base, head meta[http-equiv]')
        .forEach((element) => problems.add('tag', element.tagName.toLowerCase()));
    const reader: StyleReader = { problems, pictures: numbers, movements: movementNames(css) };
    const { rules, movements } = readStyles(css, reader);
    const sections = readPage(document.body, { ...reader, design, pictureIds });
    const root = rootPictures(rules);
    for (const picture of Object.values(pictures)) if (root.has(picture.number)) picture.root = true;

    if (problems.all.length) return { pack: null, problems: problems.all, files: {} };
    const pack = designPackSchema.safeParse({
        format: DESIGN_FORMAT,
        name: design.name,
        fonts: design.fonts,
        colors: design.colors,
        texts: design.texts,
        labels: design.labels,
        pictures,
        sections,
        rules,
        movements,
    });
    if (!pack.success) {
        pack.error.issues.forEach((issue) => problems.add('tooBig', issue.path.join('.')));
        return { pack: null, problems: problems.all, files: {} };
    }
    return { pack: pack.data, problems: [], files: Object.fromEntries([...pictureIds].map(([path, id]) => [id, path])) };
}
```

- [ ] **Step 6: Write a picture's size**

jsdom can't decode pictures, so this file has no unit test. The story and the page use it (Tasks 9 and 10).

`lib/designs/compile/measurePicture.ts`:

```ts
import type { PictureSize } from '@/lib/designs/compile/compileDesign';

// A picture's own size, from the browser's decoder. A file that isn't a picture is refused here.
export async function measurePicture(bytes: Uint8Array<ArrayBuffer>): Promise<PictureSize> {
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
}
```

- [ ] **Step 7: Run it again**

Run: `npx vitest run lib/designs/compile`
Expected: PASS, 89 tests in 2 files.

- [ ] **Step 8: Commit**

```bash
git add lib/designs/compile/page.ts lib/designs/compile/compileDesign.ts lib/designs/compile/measurePicture.ts lib/designs/compile/testDesign.ts lib/designs/compile/compileDesign.test.ts
git commit -m "Turn a designer's files into a pack" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 6: What shows, and the styles as CSS

**After the review:** the branch keeps an element’s own styles in the order they were written, closes picture addresses against line ends, and has `styleOver`, which puts the host’s choices after the design’s. It also writes the `-webkit-` names that Chrome up to 119 needs for masks and letters filled with a gradient.

**Files:**
- Create: `lib/designs/styles.ts`, `lib/designs/values.ts`, `lib/designs/textStyle.ts`
- Test: `lib/designs/styles.test.ts`, `lib/designs/values.test.ts`

- [ ] **Step 1: Write the failing tests**

`lib/designs/styles.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import { designCss, inlineStyle, pictureVars } from '@/lib/designs/styles';

const cssOf = async (css: string) => designCss((await compileSmall({ css })).pack!);

describe('designCss', () => {
    it('writes a rule for when it counts', async () => {
        expect(await cssOf('.a { color: red }')).toBe('.dz-a{color:red}');
        expect(await cssOf('@media (min-width: 600px) { .a { color: red } }')).toBe('@container dz (min-width:600px){.dz-a{color:red}}');
        expect(await cssOf('@media (hover: hover) { .a:hover { color: red } }')).toBe('@media (hover:hover){.dz-a:hover{color:red}}');
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { .a, .b { color: red } }')).toBe(
            ':where(.dz_still) .dz-a, :where(.dz_still) .dz-b{color:red}',
        );
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { .a:is(.b, .c) { color: red } }')).toBe(
            ':where(.dz_still) .dz-a:is(.dz-b,.dz-c){color:red}',
        );
        expect(await cssOf('@keyframes nod { from { rotate: 1deg } 50%, to { rotate: 2deg } }')).toBe(
            '@keyframes dz-nod{from{rotate:1deg}50%,to{rotate:2deg}}',
        );
    });

    // Every selector names something only a design has, so none can reach the rest of the app.
    it('stays inside the design', async () => {
        const { pack } = await compileDesign(circusFiles(), { measure });
        const selectors = pack!.rules.flatMap((rule) => rule.selector.split(', '));
        expect(selectors.filter((selector) => !/dz[-_)]/.test(selector))).toEqual([]);
    });
});

describe('pictureVars', () => {
    it('gives each picture its address, or only the outer element’s', async () => {
        const { pack } = await compileSmall({ css: '.a { background: url(img/a.webp) }' });
        const [id] = Object.keys(pack!.pictures);
        expect(pictureVars(pack!, { [id]: 'https://media/a"b' })).toEqual({ '--p1': 'url("https://media/a%22b")' });
        expect(pictureVars(pack!, { [id]: 'https://media/a' }, 'root')).toEqual({});
        expect(pictureVars(pack!, {})).toEqual({});
    });
});

describe('inlineStyle', () => {
    it('uses React’s names, and leaves variables alone', () => {
        expect(
            inlineStyle([
                ['transform-origin', '50% 0'],
                ['--ring', 'red'],
                ['-webkit-mask', 'none'],
            ]),
        ).toEqual({ transformOrigin: '50% 0', '--ring': 'red', WebkitMask: 'none' });
    });
});
```

`lib/designs/values.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { type DesignedSection, designValues, STARTING_WORDS } from '@/lib/designs/values';
import { createSection } from '@/lib/invitation/newSection';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const WORDS = { heading: { el: 'Ο θίασός μας', en: 'Our troupe' }, hint: { el: 'Πατήστε τους!', en: 'Tap them!' } };

function section(type: DesignedSection['type'], change: (section: DesignedSection) => void = () => {}): DesignedSection {
    let next = 0;
    const made = createSection(
        type,
        'BAPTISM',
        () => `id-${next++}`,
        (key) => (key === 'myParents' ? 'Οι γονείς μου' : key === 'godparents' ? 'Οι νονοί' : ''),
    ) as DesignedSection;
    change(made);
    return made;
}

describe('designValues', () => {
    it('shows the design’s heading while the app’s own starting words are saved, in the viewer’s language', () => {
        expect(designValues(section('parentsPhoto'), WORDS, 'el', false).texts.heading).toEqual({ shown: 'Ο θίασός μας', path: 'parentsTitle' });
        expect(designValues(section('parentsPhoto'), WORDS, 'en', false).texts.heading.shown).toBe('Our troupe');
    });

    it('shows what the host wrote, and nothing where they emptied it', () => {
        const named = (title: string) => section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentsTitle = title));
        expect(designValues(named('Μαμά και μπαμπάς'), WORDS, 'en', false).texts.heading.shown).toBe('Μαμά και μπαμπάς');
        expect(designValues(named(''), WORDS, 'en', false).texts.heading.shown).toBe('');
    });

    it('shows the design’s other texts, which have no place of their own yet', () => {
        expect(designValues(section('parentsPhoto'), WORDS, 'el', true).texts.hint).toEqual({ shown: 'Πατήστε τους!' });
    });

    it('leaves out a person with nothing in it for guests, and keeps it for the host', () => {
        const parents = section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentA.name = 'Σταύρος'));
        expect(designValues(parents, WORDS, 'el', false).items.map(({ id }) => id)).toEqual(['parentA']);
        expect(designValues(parents, WORDS, 'el', true).items.map(({ id }) => id)).toEqual(['parentA', 'parentB']);
    });

    it('says where each name is saved', () => {
        const [first] = designValues(section('godparents'), WORDS, 'el', true).items;
        expect(first.texts.name.path).toBe(`godparents.${first.id}.name`);
    });
});

// The words are in the messages too; if those change, a heading nobody touched would stop taking the design's.
it('knows the starting words of both languages', () => {
    const { text: greek } = el.SectionStart;
    const { text: english } = en.SectionStart;
    expect([...STARTING_WORDS.parentsPhoto].sort()).toEqual([greek.parents, greek.myParents, english.parents, english.myParents].sort());
    expect([...STARTING_WORDS.godparents].sort()).toEqual([greek.godparents, english.godparents].sort());
});
```

- [ ] **Step 2: Run them**

Run: `npx vitest run lib/designs/styles.test.ts lib/designs/values.test.ts`
Expected: FAIL, `Failed to resolve import "@/lib/designs/styles"` and `"@/lib/designs/values"`.

- [ ] **Step 3: Write the CSS text**

`lib/designs/styles.ts`:

```ts
import type { CSSProperties } from 'react';

import type { DesignDeclarations, DesignPack } from '@/lib/designs/format';

// A pack's rules as CSS text. The schema already refused anything that could end a rule or load an address.

const block = (style: DesignDeclarations) => style.map(([property, value]) => `${property}:${value}`).join(';');

export function designCss({ rules, movements }: Pick<DesignPack, 'rules' | 'movements'>): string {
    const lines = rules.map(({ selector, style, width, hover, still }) => {
        // The still state sits on the element around the design's own, so it can stand before any selector.
        const target = still
            ? selector
                  .split(', ')
                  .map((one) => `:where(.dz_still) ${one}`)
                  .join(', ')
            : selector;
        const rule = `${target}{${block(style)}}`;
        if (width) return `@container dz ${width}{${rule}}`;
        return hover ? `@media (hover:hover){${rule}}` : rule;
    });
    const steps = movements.map(({ name, steps: all }) => `@keyframes ${name}{${all.map(({ at, style }) => `${at}{${block(style)}}`).join('')}}`);
    return [...lines, ...steps].join('\n');
}

const cssUrl = (url: string) => `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")`;

// Each picture's address as the variable the styles read. A section gets them when it is near the screen, so its
// pictures don't load before that; the outer element only gets the ones it draws itself.
export function pictureVars(pack: DesignPack, urls: Readonly<Record<string, string>>, only?: 'root'): CSSProperties {
    const vars: Record<string, string> = {};
    for (const [id, picture] of Object.entries(pack.pictures))
        if (urls[id] && (!only || picture.root)) vars[`--p${picture.number}`] = cssUrl(urls[id]);
    return vars as CSSProperties;
}

const camel = (property: string) =>
    property.startsWith('--') ? property : property.replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

export function inlineStyle(style: DesignDeclarations | undefined): CSSProperties {
    return Object.fromEntries((style ?? []).map(([property, value]) => [camel(property), value])) as CSSProperties;
}
```

- [ ] **Step 4: Write what each place shows**

`lib/designs/values.ts`:

```ts
import type { DesignSectionName } from '@/lib/designs/contract';
import type { DesignWords } from '@/lib/designs/format';
import { personHasContent } from '@/lib/invitation/listContent';
import type { InvitationSection } from '@/lib/invitation/sections';

// What each place of a designed section shows, from the event's saved section and the design's own words.

type SectionOf<T extends InvitationSection['type']> = Extract<InvitationSection, { type: T }>;
export type DesignedSection = SectionOf<'parentsPhoto'> | SectionOf<'godparents'>;

export const DESIGN_SECTION_OF: Record<DesignedSection['type'], DesignSectionName> = { parentsPhoto: 'parents', godparents: 'godparents' };

export type DesignText = {
    shown: string;
    // Where it is saved. None for a text only the design has, which nobody can edit yet.
    path?: string;
};
export type DesignItem = { id: string; texts: Record<string, DesignText> };
export type DesignValues = { texts: Record<string, DesignText>; items: DesignItem[] };

// The words a new section starts with, in both languages: a heading still saying them was never touched by the host,
// so the design's own shows (SectionStart.text in messages; values.test.ts keeps them equal).
export const STARTING_WORDS: Record<DesignedSection['type'], readonly string[]> = {
    parentsPhoto: ['Οι γονείς μου', 'My parents', 'Οι γονείς', 'Parents'],
    godparents: ['Οι νονοί', 'Godparents'],
};

function headingOf(section: DesignedSection): { path: string; saved: string } {
    return section.type === 'parentsPhoto'
        ? { path: 'parentsTitle', saved: section.data.parentsTitle }
        : { path: 'godparentsTitle', saved: section.data.godparentsTitle };
}

function peopleOf(section: DesignedSection): { id: string; person: { name: string }; texts: Record<string, DesignText> }[] {
    if (section.type === 'godparents') {
        return section.data.godparents.map((person) => ({
            id: person.id,
            person,
            texts: { name: { shown: person.name, path: `godparents.${person.id}.name` } },
        }));
    }
    return (['parentA', 'parentB'] as const).map((id) => {
        const person = section.data[id];
        return { id, person, texts: { name: { shown: person.name, path: `${id}.name` }, label: { shown: person.label, path: `${id}.label` } } };
    });
}

export function designValues(section: DesignedSection, words: Record<string, DesignWords>, lang: 'el' | 'en', editing: boolean): DesignValues {
    const texts: Record<string, DesignText> = Object.fromEntries(Object.entries(words).map(([name, text]) => [name, { shown: text[lang] }]));
    const { path, saved } = headingOf(section);
    texts.heading = { shown: STARTING_WORDS[section.type].includes(saved.trim()) ? (words.heading?.[lang] ?? saved) : saved, path };
    // The host sees every person, so a new one can be typed in; guests see the ones with something in them.
    const people = peopleOf(section).filter(({ person }) => editing || personHasContent({ id: '', ...person }));
    return { texts, items: people.map(({ id, texts: own }) => ({ id, texts: own })) };
}
```

- [ ] **Step 5: Write what the host chose for a text**

`SectionText` can't draw a design's text: it always adds the theme's font, colour and centring. This gives only what the host set. The drawing test in Task 8 covers it.

`lib/designs/textStyle.ts`:

```ts
import type { CSSProperties } from 'react';

import type { TextStyle } from '@/lib/invitation/primitives';

// Only what the host chose for one text. Everything else stays the design's, unlike textStyleCss, which also sets the
// theme's font, colour, centring and side margins.
export function hostTextStyle(style: TextStyle | undefined): CSSProperties {
    if (!style) return {};
    const css: CSSProperties = {};
    if (style.font) css.fontFamily = style.font;
    if (style.size) css.fontSize = `${style.size}px`;
    if (style.color) css.color = style.color;
    if (style.align) css.textAlign = style.align;
    if (style.bold !== undefined) css.fontWeight = style.bold ? 700 : 400;
    if (style.italic !== undefined) css.fontStyle = style.italic ? 'italic' : 'normal';
    if (style.letterSpacing !== undefined) css.letterSpacing = `${style.letterSpacing}px`;
    if (style.uppercase !== undefined) css.textTransform = style.uppercase ? 'uppercase' : 'none';
    if (style.lineHeight !== undefined) css.lineHeight = style.lineHeight;
    if (style.marginTop !== undefined) css.marginTop = `${style.marginTop}px`;
    if (style.marginBottom !== undefined) css.marginBottom = `${style.marginBottom}px`;
    return css;
}
```

- [ ] **Step 6: Run them again**

Run: `npx vitest run lib/designs/styles.test.ts lib/designs/values.test.ts`
Expected: PASS, 10 tests in 2 files.

- [ ] **Step 7: Commit**

```bash
git add lib/designs/styles.ts lib/designs/styles.test.ts lib/designs/values.ts lib/designs/values.test.ts lib/designs/textStyle.ts
git commit -m "Fill a design's places from the event" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 7: Movement

**After the review:** the branch also shows groups much larger than the screen, waits for movements the tap starts elsewhere in the section, reads the stars’ colours from the figure, cuts the stars at the design’s edges, and leaves no section paused when it stops. What the server drew on the first screen stays as it is, a figure counts as played only once it starts, and sections off screen rest while the host edits too.

**Files:**
- Create: `lib/designs/runtime/play.ts`, `lib/designs/runtime/stars.ts`, `lib/designs/runtime/watch.ts`
- Test: `lib/designs/runtime/play.test.ts`, `lib/designs/runtime/watch.test.ts`

- [ ] **Step 1: Write the failing tests**

`lib/designs/runtime/play.test.ts`:

```ts
import { afterEach, expect, it, vi } from 'vitest';

import { play } from '@/lib/designs/runtime/play';

// jsdom has no animations: an element here gets the ones a test gives it once its mark is on.
type FakeAnimation = { effect: { getComputedTiming: () => { endTime: number } }; finished: Promise<void>; end: () => void; stop: () => void };

function animation(endTime: number): FakeAnimation {
    let end = () => {};
    let stop = () => {};
    const finished = new Promise<void>((resolve, reject) => {
        end = resolve;
        stop = () => reject(new Error('stopped'));
    });
    return { effect: { getComputedTiming: () => ({ endTime }) }, finished, end, stop };
}

function figure(always: FakeAnimation[], onPlay: FakeAnimation[]) {
    const element = document.createElement('button');
    document.body.append(element);
    element.getAnimations = vi.fn(() => (element.dataset.play === undefined ? always : [...always, ...onPlay]) as unknown as Animation[]);
    return element;
}

afterEach(() => document.body.replaceChildren());

it('keeps its mark until the last movement ends', async () => {
    const [short, long] = [animation(800), animation(1300)];
    const lion = figure([], [short, long]);
    const done = play(lion, 'toss');
    expect(lion.dataset.play).toBe('toss');
    short.end();
    await Promise.resolve();
    expect(lion.dataset.play).toBe('toss');
    long.end();
    await done;
    expect(lion.dataset.play).toBeUndefined();
});

it('doesn’t wait for a movement that never ends, or that was already going', async () => {
    const nod = animation(Infinity);
    const jump = animation(800);
    const tiger = figure([nod], [animation(Infinity), jump]);
    const done = play(tiger, 'jump');
    jump.end();
    await done;
    expect(tiger.dataset.play).toBeUndefined();
});

it('ignores a second tap while it plays', async () => {
    const jump = animation(800);
    const tiger = figure([], [jump]);
    const first = play(tiger, 'jump');
    await play(tiger, 'rear');
    expect(tiger.dataset.play).toBe('jump');
    jump.end();
    await first;
});

it('ends when a movement is stopped halfway', async () => {
    const jump = animation(800);
    const tiger = figure([], [jump]);
    const done = play(tiger, 'jump');
    jump.stop();
    await done;
    expect(tiger.dataset.play).toBeUndefined();
});

it('ends at once when its styles move nothing', async () => {
    const tiger = figure([], []);
    await play(tiger, 'jump');
    expect(tiger.dataset.play).toBeUndefined();
});
```

`lib/designs/runtime/watch.test.ts`:

```ts
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { play } from '@/lib/designs/runtime/play';
import { watchDesign } from '@/lib/designs/runtime/watch';

vi.mock('@/lib/designs/runtime/play', () => ({ play: vi.fn(async () => {}) }));

// jsdom has no IntersectionObserver: a test says how much of an element is on screen.
let observers: FakeObserver[] = [];
class FakeObserver {
    watched = new Set<Element>();
    constructor(readonly tell: IntersectionObserverCallback) {
        observers.push(this);
    }
    observe = (element: Element) => void this.watched.add(element);
    unobserve = (element: Element) => void this.watched.delete(element);
    disconnect = () => this.watched.clear();
}

function show(element: Element, part: number, { height = 100, screen = 800 } = {}) {
    const entry = {
        target: element,
        isIntersecting: part > 0,
        intersectionRatio: part,
        intersectionRect: { height: part * height },
        rootBounds: { height: screen },
    };
    for (const observer of observers)
        if (observer.watched.has(element))
            observer.tell([entry as unknown as IntersectionObserverEntry], observer as unknown as IntersectionObserver);
}

let root: HTMLElement;
const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    observers = [];
    root = document.createElement('div');
    root.innerHTML = '<div data-dz-section="parents"><h2 data-appear="pop"></h2><button data-on-seen="jump"></button></div>';
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.mocked(play).mockClear();
});

it('shows what appears once a fifth of it is on screen, and leaves it', () => {
    watchDesign(root);
    expect(root.dataset.live).toBe('');
    show(find('h2'), 0.1);
    expect(find('h2').dataset.seen).toBeUndefined();
    show(find('h2'), 0.2);
    show(find('h2'), 0);
    expect(find('h2').dataset.seen).toBe('');
});

it('plays a figure once, when nearly all of it is on screen', () => {
    watchDesign(root);
    show(find('button'), 0.6);
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
    show(find('button'), 0.8);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledExactlyOnceWith(find('button'), 'jump');
});

it('counts a figure taller than the screen by how much of the screen it fills', () => {
    watchDesign(root);
    show(find('button'), 0.4, { height: 2000 });
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledOnce();
});

it('rests a section that is off screen', () => {
    watchDesign(root);
    show(find('[data-dz-section]'), 0);
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(true);
    show(find('[data-dz-section]'), 0.1);
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(false);
});

it('doesn’t play a figure again when the page is watched anew, and stops what waits', () => {
    const stop = watchDesign(root);
    show(find('button'), 1);
    stop();
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
    expect(root.dataset.live).toBeUndefined();
    watchDesign(root);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run them**

Run: `npx vitest run lib/designs/runtime`
Expected: FAIL, `Failed to resolve import "@/lib/designs/runtime/play"`.

- [ ] **Step 3: Write the stars**

jsdom has no layout and no animations, so the browser check covers these (Task 10).

`lib/designs/runtime/stars.ts`:

```ts
const COUNT = 20;
const COLORS = ['--burst-1', '--burst-2', '--burst-3'];
const between = (from: number, to: number) => from + Math.random() * (to - from);

// Small stars that fly out of an element and fall. They sit in the design's own outer element, so they are cut and
// cleaned up with it, and nothing on them can be tapped.
export function throwStars(element: HTMLElement): void {
    const root = element.closest<HTMLElement>('.dz_root');
    if (!root) return;
    const box = element.getBoundingClientRect();
    const frame = root.getBoundingClientRect();
    const x = box.left - frame.left + box.width / 2;
    const y = box.top - frame.top + box.height * 0.45;
    for (let index = 0; index < COUNT; index += 1) {
        const star = document.createElement('i');
        const size = between(10, 24);
        const angle = between(0, Math.PI * 2);
        const reach = between(70, 240);
        const toX = x + Math.cos(angle) * reach;
        const toY = y + Math.sin(angle) * reach * 0.8 - 60;
        star.className = 'dz_star';
        star.setAttribute('aria-hidden', 'true');
        star.style.cssText = `width:${size}px;height:${size}px;background:var(${COLORS[index % COLORS.length]})`;
        root.append(star);
        star.animate(
            [
                { transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 1 },
                { transform: `translate(${toX}px,${toY}px) rotate(${angle * 90}deg)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
                { transform: `translate(${toX}px,${toY + 260}px) rotate(${angle * 200}deg)`, opacity: 0 },
            ],
            { duration: between(1300, 2100), easing: 'cubic-bezier(.1,.8,.3,1)' },
        ).finished.then(
            () => star.remove(),
            () => star.remove(),
        );
    }
}
```

- [ ] **Step 4: Write a tapped movement**

`lib/designs/runtime/play.ts`:

```ts
import { throwStars } from '@/lib/designs/runtime/stars';

const ends = (animation: Animation) => animation.effect?.getComputedTiming().endTime !== Infinity;

// Plays one of the design's movements: the mark goes on, the design's styles start whatever they want, and the mark
// goes when the last of it has ended. A movement that never ends (an ear that always nods) isn't waited for.
export async function play(element: HTMLElement, name: string): Promise<void> {
    if (element.dataset.play !== undefined) return;
    const before = new Set(element.getAnimations({ subtree: true }));
    element.dataset.play = name;
    // Asking for the animations also makes the browser apply the new styles, so the new ones are in the list.
    const started = element.getAnimations({ subtree: true }).filter((animation) => !before.has(animation) && ends(animation));
    if (element.dataset.burst === 'stars') throwStars(element);
    // One that is stopped halfway (the element leaves the page) rejects, and counts as ended.
    await Promise.allSettled(started.map((animation) => animation.finished));
    delete element.dataset.play;
}
```

- [ ] **Step 5: Write what starts by itself**

`lib/designs/runtime/watch.ts`:

```ts
import { play } from '@/lib/designs/runtime/play';

const STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1];
const APPEARS_AT = 0.2;
const SEEN_AT = 0.8;
// The figures of one section start a little apart from each other, never in step.
const MAX_WAIT_MS = 500;

// Figures that have played by themselves: they don't again when the page is watched anew.
const played = new WeakSet<Element>();

// How much of it is on screen: of itself, or of the screen for one taller than that.
const shownPart = ({ intersectionRatio, intersectionRect, rootBounds }: IntersectionObserverEntry) =>
    Math.max(intersectionRatio, rootBounds && rootBounds.height > 0 ? intersectionRect.height / rootBounds.height : 0);

// Everything that starts by itself in a design: what appears, what plays once when it is seen, and what rests while
// its section is off screen. Returns the way to stop.
export function watchDesign(root: HTMLElement): () => void {
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const appearing = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (shownPart(entry) < APPEARS_AT) continue;
                appearing.unobserve(entry.target);
                (entry.target as HTMLElement).dataset.seen = '';
            }
        },
        { threshold: STEPS },
    );
    const playing = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (shownPart(entry) < SEEN_AT) continue;
                const element = entry.target as HTMLElement;
                playing.unobserve(element);
                played.add(element);
                const timer = setTimeout(() => {
                    timers.delete(timer);
                    void play(element, element.dataset.onSeen ?? '');
                }, Math.random() * MAX_WAIT_MS);
                timers.add(timer);
            }
        },
        { threshold: STEPS },
    );
    const resting = new IntersectionObserver((entries) => {
        for (const entry of entries) (entry.target as HTMLElement).toggleAttribute('data-away', !entry.isIntersecting);
    });

    root.querySelectorAll('[data-appear]').forEach((element) => appearing.observe(element));
    root.querySelectorAll('[data-on-seen]').forEach((element) => {
        if (!played.has(element)) playing.observe(element);
    });
    root.querySelectorAll('[data-dz-section]').forEach((element) => resting.observe(element));
    // From here on what hasn't appeared is hidden (design.css). Before this line runs, or without scripts, all shows.
    root.dataset.live = '';

    return () => {
        [appearing, playing, resting].forEach((observer) => observer.disconnect());
        timers.forEach(clearTimeout);
        delete root.dataset.live;
    };
}
```

- [ ] **Step 6: Run them again**

Run: `npx vitest run lib/designs/runtime`
Expected: PASS, 10 tests in 2 files.

- [ ] **Step 7: Commit**

```bash
git add lib/designs/runtime
git commit -m "Start a design's movements on tap and on screen" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 8: Drawing

**After the review:** the branch is right where it differs from the code below. There is no `contents`: `useDesignRuntime` notices new elements by itself. A heading stays as it is typed until it is closed (`useTypedText`). The clean start no longer sets `min-width: 0` or `max-width: 100%`, so pictures and figures keep the design’s size. Each pack has an `id`, and its rules and movements only count inside its own frame. Stars fly in the frame and not among the sections. The frame cuts the design at its sides, its bottom and 80 px above it. Another version of a design is drawn from the start. A text keeps its `id` while the host edits. `font` and `margin` written on an element are split when the file is read (`compile/shorthands.ts`).

**Files:**
- Create: `hooks/useNearScreen.ts`, `hooks/useDesignRuntime.ts`, `components/designs/design.css`, `components/designs/DesignNode.tsx`, `components/designs/DesignSection.tsx`, `components/designs/DesignRoot.tsx`
- Create: `components/designs/proof/proofDocument.ts`, `proofFont.ts`, `loadProofDesign.ts`, `DesignProof.tsx`
- Modify: `app/globals.css` (the line `button:not(:disabled):hover {`), `components/saveMyDate/editor/text/textEditing.css` (9 selectors)
- Test: `components/designs/DesignSection.test.tsx`

- [ ] **Step 1: Write the failing test**

`components/designs/DesignSection.test.tsx`:

```tsx
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import type { InvitationDocument } from '@/lib/invitation/document';
import en from '@/messages/en.json';

vi.mock('@/components/designs/proof/proofFont', () => ({ proofFont: { style: { fontFamily: 'Playpen Sans' } } }));

let design: ProofDesign;
beforeAll(async () => {
    const compiled = await compileDesign(circusFiles(), { measure });
    design = { ...compiled, urls: Object.fromEntries(Object.entries(compiled.files).map(([id, path]) => [id, `/design-proof/${path}`])) };
});

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

afterEach(cleanup);

const draw = (props: { lang?: 'el' | 'en'; editing?: boolean; start?: InvitationDocument; design?: ProofDesign } = {}) =>
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <DesignProof design={design} lang="el" still {...props} />
        </NextIntlClientProvider>,
    );

// A small design of the parents, with one look for both.
async function parentsDesign(look: string): Promise<ProofDesign> {
    const body = `<section data-section="parents"><div class="list" data-each="people"><p data-item>${look}</p></div></section>`;
    return { ...(await compileSmall({ body })), urls: {} };
}

describe('a designed section', () => {
    it('shows the event’s own names and the design’s heading', () => {
        draw();
        expect(screen.getByRole('heading', { name: 'Ο θίασός μας' })).toBeTruthy();
        expect(screen.getByText('Σταύρος').className).toContain('dz-name');
        expect(screen.getByText('Ο μπαμπάς')).toBeTruthy();
    });

    // So "section + section" and "body > section" mean what they do in the designer's page, and "div" isn't the outer element.
    it('stands right inside the outer element, which is none of the design’s own', () => {
        draw();
        expect(document.querySelectorAll('.dz_root > section.dz')).toHaveLength(2);
        expect(document.querySelector('.dz_root')?.classList.contains('dz')).toBe(false);
    });

    it('gets its pictures once it is near the screen', () => {
        const near: IntersectionObserverCallback[] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class extends QuietObserver {
                constructor(tell: IntersectionObserverCallback) {
                    super();
                    near.push(tell);
                }
            },
        );
        draw();
        const picture = () => document.querySelector<HTMLElement>('[data-dz-section="parents"]')!.style.getPropertyValue('--p1');
        expect(picture()).toBe('');
        act(() => near.forEach((tell) => tell([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)));
        expect(picture()).toContain('/design-proof/img/');
    });

    it('speaks the viewer’s language where the words are the design’s', () => {
        draw({ lang: 'en' });
        expect(screen.getByRole('heading', { name: 'Our troupe' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tiger, jumps' })).toBeTruthy();
        expect(screen.getByAltText('Horse').getAttribute('src')).toBe('/design-proof/img/horse.webp');
    });

    it('takes the looks in turns, and numbers the items', () => {
        const start = proofDocument();
        const godparents = start.sections[1];
        if (godparents.type === 'godparents') godparents.data.godparents.push({ id: 'third', name: 'Γιώργος' });
        draw({ start });
        const cards = [...document.querySelectorAll<HTMLElement>('[data-dz-section="godparents"] .dz-card')];
        expect(cards.map((card) => card.querySelector('button')?.getAttribute('aria-label'))).toEqual([
            'Ελέφαντας, πηδάει',
            'Λιοντάρι, πετάει το καπέλο',
            'Ελέφαντας, πηδάει',
        ]);
        expect(cards.map((card) => card.style.getPropertyValue('--i'))).toEqual(['0', '1', '2']);
        expect(cards[0].parentElement?.style.getPropertyValue('--count')).toBe('3');
    });

    it('puts what the host chose for a text on top of the design', () => {
        const start = proofDocument();
        start.sections[0].textStyles = { 'parentA.name': { size: 40, color: '#123456' } };
        draw({ start });
        expect(screen.getByText('Σταύρος').getAttribute('style')).toBe('font-size: 40px; color: rgb(18, 52, 86);');
        expect(screen.getByText('Σέβη').getAttribute('style')).toBeNull();
    });

    it('puts what the host chose after a style the design wrote on the text itself', async () => {
        const start = proofDocument();
        start.sections[0].textStyles = { 'parentA.name': { marginTop: 9 } };
        draw({ start, design: await parentsDesign('<b data-text="name" style="margin-top: 2px; margin: 3px"></b>') });
        expect(screen.getByText('Σταύρος').style.marginTop).toBe('9px');
        expect(screen.getByText('Σέβη').style.marginTop).toBe('3px');
    });

    it('keeps the space between two texts, and between two items', async () => {
        draw({ design: await parentsDesign('<b data-text="name"></b> <i data-text="label"></i>') });
        expect(document.querySelector('.dz-list')?.textContent).toBe('Σταύρος Ο μπαμπάς Σέβη Η μαμά');
    });

    it('draws no list and no text with nothing in it', () => {
        const start = proofDocument();
        const [parents] = start.sections;
        if (parents.type === 'parentsPhoto') {
            parents.data.parentsTitle = '';
            parents.data.parentA.name = '';
            parents.data.parentB.name = '';
        }
        draw({ start });
        const sheet = document.querySelector('[data-dz-section="parents"]')!;
        expect(sheet.querySelector('h2')).toBeNull();
        expect(sheet.querySelector('.dz-cast')).toBeNull();
    });
});

it('keeps a decoration away from screen readers, with its description', async () => {
    const compiled = await compileSmall({
        body: '<section data-section="godparents"><img src="img/a.webp" data-decor><div data-each="people"><b data-item data-text="name"></b></div></section>',
    });
    const [id] = Object.keys(compiled.files);
    draw({ design: { ...compiled, urls: { [id]: '/a.webp' } } });
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByAltText('Λέξη').getAttribute('aria-hidden')).toBe('true');
});

describe('while the host edits', () => {
    it('opens a name for typing with the design’s look', async () => {
        draw({ editing: true });
        fireEvent.click(screen.getByText('Σταύρος'));
        const box = await screen.findByRole('textbox');
        expect(box.textContent).toBe('Σταύρος');
        expect(box.closest('.dz-name')).not.toBeNull();
    });

    it('keeps a text only the design has out of reach', () => {
        draw({ editing: true });
        expect(screen.getByText('Οι πρωταγωνιστές της ημέρας. Πατήστε τους!').closest('.smd-text')).toBeNull();
    });
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run components/designs`
Expected: FAIL, `Failed to resolve import "@/components/designs/proof/DesignProof"`.

- [ ] **Step 3: Write the two hooks**

`hooks/useNearScreen.ts`:

```ts
import { useEffect, useState } from 'react';

// Whether an element is on screen or about a screen away from it. Once near, it stays so.
export function useNearScreen() {
    const [element, ref] = useState<HTMLElement | null>(null);
    const [near, setNear] = useState(false);
    useEffect(() => {
        if (!element || near) return;
        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setNear(true), {
            rootMargin: '100% 0px',
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [element, near]);
    return { ref, near };
}
```

`hooks/useDesignRuntime.ts`:

```ts
import { type MouseEvent, type RefObject, useCallback, useLayoutEffect } from 'react';

import { play } from '@/lib/designs/runtime/play';
import { watchDesign } from '@/lib/designs/runtime/watch';

type DesignRuntimeOptions = {
    root: RefObject<HTMLElement | null>;
    // Movement is off: the visitor asked for less of it, or a story is being pictured.
    still: boolean;
    // The host is editing: everything shows at once and nothing starts by itself. A tapped figure still plays.
    editing: boolean;
    // Changes when other elements are on the page, so they are watched too.
    contents: string;
};

// A design's own interactions. One listener on the outer element is enough for every figure in it.
export function useDesignRuntime({ root, still, editing, contents }: DesignRuntimeOptions) {
    useLayoutEffect(() => {
        const element = root.current;
        return element && !still && !editing ? watchDesign(element) : undefined;
    }, [root, still, editing, contents]);

    const onClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const figure = (event.target as Element).closest<HTMLElement>('[data-on-tap]');
            if (figure && !still) void play(figure, figure.dataset.onTap ?? '');
        },
        [still],
    );
    return { onClick };
}
```

- [ ] **Step 4: Write the drawing styles**

`.dz_frame` is the box that widths are measured by, so it has to stand around the design's own outer element.

`components/designs/design.css`:

```css
/* A design's page. Its own styles come with the design (lib/designs/styles.ts) and stand outside every layer, so they
   win over the clean start below, which wins over the app's. */
.dz_frame {
    container: dz / inline-size;
    --dz-vh: 1svh;
}

.dz_root {
    position: relative;
    isolation: isolate;
    /* Full-width sheets and flying stars never make the page scroll sideways */
    overflow-x: clip;
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
}

@layer base, dz-start;
@layer dz-start {
    /* A clean start: what a browser and the app give an element is gone */
    .dz,
    .dz_root {
        box-sizing: border-box;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-align: inherit;
        list-style: none;
    }
    img.dz {
        display: inline-block;
        max-width: 100%;
        height: auto;
        vertical-align: middle;
        user-select: none;
        -webkit-user-drag: none;
        pointer-events: none;
    }
    .dz_root {
        color: var(--dz-text);
        font-family: var(--body-font);
        /* The stars' colours, unless the design's own styles set them */
        --burst-1: var(--dz-star-1);
        --burst-2: var(--dz-star-2);
        --burst-3: var(--dz-star-3);
    }
    button.dz {
        appearance: none;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
    }
    /* A host's line breaks stay */
    .dz_text {
        white-space: pre-wrap;
        overflow-wrap: break-word;
    }
}

/* What appears waits unseen, once the page can show it (watch.ts) */
.dz_root[data-live] [data-appear]:not([data-seen]) {
    opacity: 0;
}

/* A section off screen rests */
.dz_root [data-away],
.dz_root [data-away] *,
.dz_root [data-away]::before,
.dz_root [data-away]::after,
.dz_root [data-away] *::before,
.dz_root [data-away] *::after {
    animation-play-state: paused !important;
}

/* No movement at all */
.dz_still .dz_root,
.dz_still .dz_root *,
.dz_still .dz_root *::before,
.dz_still .dz_root *::after {
    animation: none !important;
    transition: none !important;
}

.dz_star {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    pointer-events: none;
    clip-path: polygon(50% 0, 63% 34%, 98% 35%, 70% 57%, 80% 91%, 50% 71%, 20% 91%, 30% 57%, 2% 35%, 37% 34%);
}
```

- [ ] **Step 5: Write one element, one section and the outer element**

`components/designs/DesignNode.tsx`:

```tsx
import { type CSSProperties, Fragment, type Ref } from 'react';

import type { DesignNode as Node, DesignPack } from '@/lib/designs/format';
import { inlineStyle, styleOver } from '@/lib/designs/styles';
import { hostTextStyle } from '@/lib/designs/textStyle';
import type { DesignedSection, DesignItem, DesignValues } from '@/lib/designs/values';
import type { RenderContext } from '@/lib/invitation/render';
import { cn } from '@/lib/utils';

export type DesignScene = {
    pack: DesignPack;
    // Each picture's address, by its id in the pack.
    urls: Readonly<Record<string, string>>;
    section: DesignedSection;
    values: DesignValues;
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
};

type DesignNodeProps = {
    node: Node;
    scene: DesignScene;
    // The item it is drawn for, inside a list.
    item?: DesignItem;
    // What the app adds to this element: an item's number, a section's name.
    extra?: { ref?: Ref<HTMLElement>; style?: CSSProperties; attributes?: Record<string, string> };
};

// The marks a movement or a style reads while the page runs. The rest are only for the compiler and the classes.
const LIVE_MARKS = ['on-tap', 'on-seen', 'appear', 'burst'] as const;

function attributesOf(node: Node, scene: DesignScene): Record<string, string | undefined> {
    const attributes: Record<string, string | undefined> = { id: node.id };
    for (const mark of LIVE_MARKS) if (node.marks?.[mark] !== undefined) attributes[`data-${mark}`] = node.marks[mark];
    if (node.marks?.label) attributes['aria-label'] = scene.pack.labels[node.marks.label]?.[scene.lang];
    if (node.marks?.decor !== undefined) attributes['aria-hidden'] = 'true';
    if (node.tag === 'button') attributes.type = 'button';
    return attributes;
}

// One element of a design, and everything in it.
export function DesignNode({ node, scene, item, extra }: DesignNodeProps) {
    const { pack, urls, values, section, ctx, lang } = scene;
    const Tag = node.tag;
    const className = cn('dz', node.classes);
    const style = { ...inlineStyle(node.style), ...extra?.style };
    const attributes = { ...attributesOf(node, scene), ...extra?.attributes };

    // A text of the event, typed in place while the host edits
    const place = node.marks?.text;
    if (place) {
        const text = (item ? item.texts : values.texts)[place];
        if (!text) return null;
        const own = text.path ? styleOver(style, hostTextStyle(section.textStyles[text.path])) : style;
        if (ctx.renderText && text.path) {
            const target = { kind: 'field' as const, sectionId: section.id, path: text.path };
            return ctx.renderText({ target, value: text.shown, hint: ctx.hint?.(section, text.path), tag: Tag, className, style: own });
        }
        if (!text.shown.trim()) return null;
        return (
            <Tag className={className} style={own} {...attributes}>
                {text.shown}
            </Tag>
        );
    }

    // A picture
    if (node.tag === 'img') {
        const picture = node.picture ? pack.pictures[node.picture] : undefined;
        if (!node.picture || !picture) return null;
        return (
            // eslint-disable-next-line @next/next/no-img-element -- drawn at the size the design gives it, from files already small
            <img
                src={urls[node.picture]}
                alt={picture.alt[lang]}
                width={picture.width}
                height={picture.height}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={className}
                style={style}
                {...attributes}
            />
        );
    }
    if (node.tag === 'br') return <br />;

    // A list: its looks take turns, with a space between two items as between any two elements of a page
    if (node.marks?.each !== undefined) {
        const looks = node.children ?? [];
        if (!looks.length || !values.items.length) return null;
        return (
            <Tag ref={extra?.ref} className={className} style={{ ...style, '--count': values.items.length } as CSSProperties} {...attributes}>
                {values.items.map((one, index) => (
                    <Fragment key={one.id}>
                        {index > 0 && ' '}
                        <DesignNode
                            node={looks[index % looks.length]}
                            scene={scene}
                            item={one}
                            extra={{ style: { '--i': index } as CSSProperties }}
                        />
                    </Fragment>
                ))}
            </Tag>
        );
    }

    return (
        <Tag ref={extra?.ref} className={className} style={style} {...attributes}>
            {node.children?.map((child, index) => (
                <Fragment key={index}>
                    {child.space && ' '}
                    <DesignNode node={child} scene={scene} item={item} />
                </Fragment>
            ))}
        </Tag>
    );
}
```

`components/designs/DesignSection.tsx`:

```tsx
import { DesignNode } from '@/components/designs/DesignNode';
import { useNearScreen } from '@/hooks/useNearScreen';
import type { DesignPack } from '@/lib/designs/format';
import { pictureVars } from '@/lib/designs/styles';
import { DESIGN_SECTION_OF, type DesignedSection, designValues } from '@/lib/designs/values';
import type { RenderContext } from '@/lib/invitation/render';

type DesignSectionProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    section: DesignedSection;
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
};

// One section of the invitation, drawn by the design.
export function DesignSection({ pack, urls, section, lang, ctx }: DesignSectionProps) {
    const name = DESIGN_SECTION_OF[section.type];
    const node = pack.sections[name];
    const { ref, near } = useNearScreen();
    if (!node) return null;
    const values = designValues(section, pack.texts[name] ?? {}, lang, Boolean(ctx.renderText));
    // Its pictures load when it is near. Nothing stands around it: styles such as "section + section" count on that.
    const extra = {
        ref,
        style: near ? pictureVars(pack, urls) : undefined,
        attributes: { 'data-dz-section': name, 'data-section-id': section.id },
    };
    return <DesignNode node={node} scene={{ pack, urls, section, values, lang, ctx }} extra={extra} />;
}
```

`components/designs/DesignRoot.tsx`:

```tsx
import './design.css';

import { type CSSProperties, type ReactNode, useMemo, useRef } from 'react';

import { useDesignRuntime } from '@/hooks/useDesignRuntime';
import type { DesignPack } from '@/lib/designs/format';
import { designCss, pictureVars } from '@/lib/designs/styles';
import { cn } from '@/lib/utils';

type DesignRootProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    // The fonts' CSS names: the design's, or the pair the host picked.
    titleFont: string;
    bodyFont: string;
    still: boolean;
    editing: boolean;
    // The sections drawn, so new ones are watched too.
    contents: string;
    children: ReactNode;
};

// The outer element of a design: its styles, its fonts and everything in it that moves.
export function DesignRoot({ pack, urls, titleFont, bodyFont, still, editing, contents, children }: DesignRootProps) {
    const root = useRef<HTMLDivElement>(null);
    const { onClick } = useDesignRuntime({ root, still, editing, contents });
    const css = useMemo(() => designCss(pack), [pack]);
    const { colors } = pack;
    const style = {
        ...pictureVars(pack, urls, 'root'),
        '--title-font': titleFont,
        '--body-font': bodyFont,
        '--dz-text': colors.text,
        '--dz-star-1': colors.primary,
        '--dz-star-2': colors.secondary,
        '--dz-star-3': colors.buttonBg,
    } as CSSProperties;

    return (
        <div className={cn('dz_frame', still && 'dz_still')}>
            <style>{css}</style>
            {/* Taps on figures; each one is a button of its own */}
            <div ref={root} className="dz_root" style={style} onClick={onClick}>
                {children}
            </div>
        </div>
    );
}
```

- [ ] **Step 6: Write the proof's event, font, loader and frame**

`components/designs/proof/proofDocument.ts`:

```ts
import { type InvitationDocument } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';

const WORDS: Record<string, string> = { myParents: 'Οι γονείς μου', dad: 'Ο μπαμπάς', mom: 'Η μαμά', godparents: 'Οι νονοί' };

// A baptism's parents and godparents as a new event stores them, headings included, with names typed in.
export function proofDocument(): InvitationDocument {
    let next = 0;
    const newId = () => `proof-${next++}`;
    const text = (key: string) => WORDS[key] ?? '';
    const parents = createSection('parentsPhoto', 'BAPTISM', newId, text);
    const godparents = createSection('godparents', 'BAPTISM', newId, text);
    if (parents.type === 'parentsPhoto') {
        parents.data.parentA.name = 'Σταύρος';
        parents.data.parentB.name = 'Σέβη';
    }
    if (godparents.type === 'godparents') {
        godparents.data.godparents = [
            { id: newId(), name: 'Ελένη' },
            { id: newId(), name: 'Νίκος' },
        ];
    }
    return { schemaVersion: 1, themeId: 'proof', overrides: {}, sections: [parents, godparents] };
}
```

`components/designs/proof/proofFont.ts`:

```ts
import { Playpen_Sans } from 'next/font/google';

// The circus's font. A live design names a font from our library; this one isn't in it yet.
export const proofFont = Playpen_Sans({ weight: ['400', '600', '800'], subsets: ['greek', 'latin'], display: 'swap' });
```

`components/designs/proof/loadProofDesign.ts`:

```ts
import { type CompiledDesign, compileDesign } from '@/lib/designs/compile/compileDesign';
import { measurePicture } from '@/lib/designs/compile/measurePicture';

const FOLDER = '/design-proof';

export type ProofDesign = CompiledDesign & { urls: Record<string, string> };

async function read(path: string): Promise<Uint8Array<ArrayBuffer>> {
    const response = await fetch(`${FOLDER}/${path}`);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

// The circus's troupe, read and compiled in the browser as admin will do it with an uploaded file.
export async function loadProofDesign(): Promise<ProofDesign> {
    const json = await read('design.json');
    const pictures = Object.keys((JSON.parse(new TextDecoder().decode(json)) as { pictures: object }).pictures);
    const paths = ['index.html', ...pictures];
    const files = await Promise.all(paths.map(read));
    const compiled = await compileDesign(new Map([['design.json', json], ...paths.map((path, index) => [path, files[index]] as const)]), {
        measure: measurePicture,
    });
    return { ...compiled, urls: Object.fromEntries(Object.entries(compiled.files).map(([id, path]) => [id, `${FOLDER}/${path}`])) };
}
```

`components/designs/proof/DesignProof.tsx`:

```tsx
'use client';

import { useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { proofFont } from '@/components/designs/proof/proofFont';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useEditableRenderContext } from '@/hooks/useEditableRenderContext';
import type { DesignedSection } from '@/lib/designs/values';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

type DesignProofProps = {
    design: ProofDesign;
    lang: 'el' | 'en';
    editing?: boolean;
    // A story is pictured without movement.
    still?: boolean;
    // The event to draw instead of the usual one.
    start?: InvitationDocument;
};

const noMedia = () => undefined;

function themeOf({ pack }: ProofDesign): ThemeDesign {
    const plain = { mode: 'cover' as const, stableRepeat: false };
    const { text, primary, secondary, buttonBg, buttonText } = pack!.colors;
    return {
        backgrounds: { top: plain, content: plain, extra: plain },
        art: {},
        colors: { text, primary, secondary, buttonBg, buttonText },
        fonts: pack!.fonts,
        autoTextContrast: true,
        photoShape: 'rounded',
        textAnimation: 'none',
        elements: [],
        frames: [],
        transitions: [],
    };
}

type SheetsProps = { design: ProofDesign; document: InvitationDocument; ctx: RenderContext; lang: 'el' | 'en'; editing: boolean; still: boolean };

function Sheets({ design, document, ctx: plain, lang, editing, still }: SheetsProps) {
    const ctx = useEditableRenderContext(plain);
    const sections = document.sections.filter(
        (section): section is DesignedSection => section.type === 'parentsPhoto' || section.type === 'godparents',
    );
    return (
        <DesignRoot
            pack={design.pack!}
            urls={design.urls}
            titleFont={proofFont.style.fontFamily}
            bodyFont={proofFont.style.fontFamily}
            still={still}
            editing={editing}
            contents={sections.map((section) => section.id).join()}
        >
            {sections.map((section) => (
                <DesignSection key={section.id} pack={design.pack!} urls={design.urls} section={section} lang={lang} ctx={ctx} />
            ))}
        </DesignRoot>
    );
}

// The circus's troupe drawn by its design, for guests or while the host types. Only for the proof's story and page.
export function DesignProof({ design, lang, editing = false, still = false, start }: DesignProofProps) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    const calm = Boolean(useReducedMotion()) || still;
    const theme = useMemo(() => themeOf(design), [design]);
    const ctx = useMemo(() => buildRenderContext(document, theme, noMedia), [document, theme]);
    const sheets = <Sheets design={design} document={document} ctx={ctx} lang={lang} editing={editing} still={calm} />;
    if (!editing) return sheets;
    return (
        <InlineTextEditing store={store} document={document} theme={theme} eventType="BAPTISM" variant="feed">
            {sheets}
        </InlineTextEditing>
    );
}
```

- [ ] **Step 7: Change the app's two stylesheets**

The app dims every button under the mouse, and on a phone that stays after a tap. The editor's outlines only count inside `.smd-invitation`, which a design's outer element must not carry. Both files have Windows line endings, which this keeps.

```bash
node -e "
const fs = require('fs');
const swap = (file, from, to, times) => {
    const text = fs.readFileSync(file, 'utf8');
    if (text.split(from).length - 1 !== times) throw new Error(file + ' has changed');
    fs.writeFileSync(file, text.split(from).join(to));
};
swap('app/globals.css', 'button:not(:disabled):hover {', '/* A design\'s figures (components/designs) keep their own look: on a phone the hover stays after a tap. */\r\nbutton:not(:disabled):not(:where(.dz)):hover {', 1);
swap('components/saveMyDate/editor/text/textEditing.css', '.smd-text-editing .smd-invitation ', '.smd-text-editing :is(.smd-invitation, .dz_root) ', 9);
"
git diff --stat
```

Expected: `app/globals.css | 3 ++-` and `textEditing.css | 18 +++++++++---------`.

- [ ] **Step 8: Run the test again**

Run: `npx vitest run components/designs`
Expected: PASS, 12 tests.

- [ ] **Step 9: Commit**

```bash
git add hooks/useNearScreen.ts hooks/useDesignRuntime.ts components/designs app/globals.css components/saveMyDate/editor/text/textEditing.css
git commit -m "Draw a design's sections, typed in as today" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 9: The stories

**Files:**
- Create: `components/designs/proof/DesignProof.stories.tsx`

- [ ] **Step 1: Write them**

`components/designs/proof/DesignProof.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import { loadProofDesign, type ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import type { InvitationDocument } from '@/lib/invitation/document';

type StoryProps = { editing?: boolean; still?: boolean; start?: InvitationDocument };

// The sheets' painted edges and backgrounds are CSS pictures, which Storybook doesn't wait for, so they are fetched first.
async function loadDesign(): Promise<{ design: ProofDesign }> {
    const design = await loadProofDesign();
    await Promise.all(
        Object.values(design.urls).map((url) => {
            const image = new Image();
            image.src = url;
            return image.decode();
        }),
    );
    return { design };
}

const meta = {
    title: 'Designs/Circus troupe',
    component: DesignProofStory,
    parameters: { layout: 'fullscreen' },
    loaders: [loadDesign],
    render: (args, { loaded }) => <DesignProofStory {...args} design={(loaded as { design: ProofDesign }).design} />,
} satisfies Meta<typeof DesignProofStory>;

export default meta;
type Story = StoryObj<typeof meta>;

function DesignProofStory({ design, ...props }: StoryProps & { design?: ProofDesign }) {
    const lang = useLocale() === 'el' ? 'el' : 'en';
    if (!design) return null;
    return (
        // The sky above, which the first sheet's wet edge lies over
        <div style={{ paddingTop: 120, background: '#bfe4f1' }}>
            <DesignProof design={design} lang={lang} {...props} />
        </div>
    );
}

// Everything moving, as guests see it. Not pictured: no two moments are the same.
export const Moving: Story = { tags: ['visual-skip'] };

// The same with movement off.
export const Still: Story = { args: { still: true } };

function longNames(): InvitationDocument {
    const document = proofDocument();
    const [parents, godparents] = document.sections;
    if (parents.type === 'parentsPhoto') parents.data.parentA.name = 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου';
    if (godparents.type === 'godparents') godparents.data.godparents.push({ id: 'third', name: 'Γιώργος' });
    return document;
}

// A long name and a third godparent, whose card takes the first look again.
export const LongNamesAndThree: Story = { args: { still: true, start: longNames() } };

// The host types over a parent's name.
export const Typing: Story = {
    args: { editing: true, still: true },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Σταύρος' }));
        const box = await within(canvasElement).findByRole('textbox');
        await userEvent.type(box, ' Μ.');
        await waitFor(() => expect(box).toHaveTextContent('Σταύρος Μ.'));
    },
};
```

- [ ] **Step 2: Look at them**

Run: `npx storybook dev -p 6127 --ci --no-open` in the background, then open `http://localhost:6127` in the browser pane with `preview_start {url}`.

Expected, at 390 px and at 1280 px, under *Designs / Circus troupe*:

| Story | What shows |
|---|---|
| Moving | Two painted sheets, the second over the first with a ragged wet edge. The cards pop in, each animal moves once, then its head, tail or body keeps moving |
| Still | The same, nothing moves |
| Long names and three | The long name wraps inside its card. The third godparent stands on the elephant's ball |
| Typing | «Σταύρος Μ.» in the design's red letters, with the editor's dashed line |

Stop the server by its own process id when done.

- [ ] **Step 3: Commit**

```bash
git checkout -- AGENTS.md
git add components/designs/proof/DesignProof.stories.tsx
git commit -m "Show the circus's troupe in Storybook" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 10: The page for phones

**After the review:** the check leaves out errors about `/_vercel/` addresses. Only Vercel serves those two scripts, so on this computer they are always missing.

**Files:**
- Create: `components/designs/proof/DesignProofPage.tsx`, `app/(saveMyDate)/save-my-date/design-proof/page.tsx`
- Test: `app/(saveMyDate)/save-my-date/design-proof/page.test.tsx`

- [ ] **Step 1: Write the failing test**

`app/(saveMyDate)/save-my-date/design-proof/page.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
);
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'el', getMessages: async () => ({}) }));
vi.mock('@/components/designs/proof/DesignProofPage', () => ({
    DesignProofPage: ({ editing, lang }: { editing: boolean; lang: string }) => <p>{`${lang} ${editing ? 'edit' : 'guest'}`}</p>,
}));

import Page, { metadata } from './page';

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

it.each([
    [{}, 'el guest'],
    [{ edit: '1', lang: 'en' }, 'en edit'],
])('shows the troupe with %j', async (params, shown) => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    render(await Page({ searchParams: Promise.resolve(params) }));
    expect(screen.getByText(shown)).toBeTruthy();
});

it('isn’t there on the production site, and never in a search', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_NOT_FOUND');
    expect(metadata.robots).toEqual({ index: false, follow: false });
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run "app/(saveMyDate)/save-my-date/design-proof"`
Expected: FAIL, `Failed to resolve import "./page"`.

- [ ] **Step 3: Write the page**

`components/designs/proof/DesignProofPage.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import { loadProofDesign, type ProofDesign } from '@/components/designs/proof/loadProofDesign';

// The proof on a page of its own, with sky above and below so the sheets come in by scrolling.
export function DesignProofPage({ editing, lang }: { editing: boolean; lang: 'el' | 'en' }) {
    const [design, setDesign] = useState<ProofDesign | null>(null);
    useEffect(() => {
        loadProofDesign().then(setDesign, console.error);
    }, []);
    return (
        <main style={{ padding: '70vh 0 40vh', background: '#bfe4f1' }}>
            {design?.pack && <DesignProof design={design} lang={lang} editing={editing} />}
            {/* What is wrong with the file, for whoever changes it */}
            {design && !design.pack && <pre>{JSON.stringify(design.problems, null, 2)}</pre>}
        </main>
    );
}
```

`app/(saveMyDate)/save-my-date/design-proof/page.tsx`:

```tsx
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';

import { DesignProofPage } from '@/components/designs/proof/DesignProofPage';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';

export const metadata: Metadata = { robots: { index: false, follow: false } };

type ProofPageProps = { searchParams: Promise<{ edit?: string; lang?: string }> };

// Not on the production site: the circus's troupe on a real phone, before the rest of the designs are built.
// ?edit=1 opens it as the host edits it, ?lang=en in English.
export default async function DesignProofRoute({ searchParams }: ProofPageProps) {
    if (!showsSaveMyDate()) notFound();
    const [{ edit, lang }, locale, messages] = await Promise.all([searchParams, getLocale(), getMessages()]);
    return (
        <NextIntlClientProvider locale={locale} messages={messages}>
            <DesignProofPage editing={edit === '1'} lang={lang === 'en' ? 'en' : 'el'} />
        </NextIntlClientProvider>
    );
}
```

- [ ] **Step 4: Run it again**

Run: `npx vitest run "app/(saveMyDate)/save-my-date/design-proof"`
Expected: PASS, 3 tests.

- [ ] **Step 5: Build as the live site is built, and check the page in two browsers**

This is the first time css-tree goes through the app's real production build. A tiny separate app with the same versions built and ran it with Turbopack on 27 December. If this build fails on css-tree's own files, import from `css-tree/dist/csstree.esm` instead, in the four compile files that use it.

```bash
NODE_OPTIONS=--max-old-space-size=9000 npx next build
npx next start -p 3127
```

Run `next start` in the background. Then:

```bash
node docs/superpowers/plans/2026-12-27-invitation-designs-proof/check.cjs "$(pwd -W)/node_modules/playwright-core" http://localhost:3127/save-my-date/design-proof "<scratchpad>/proof"
```

Expected: `200, noindex: true`, 28 lines that start with `pass`, then `all pass`. It takes about 50 seconds. Look at the pictures it leaves too. If a browser is missing, run `npx playwright-core install chromium webkit` once.

- [ ] **Step 6: Commit**

```bash
git checkout -- AGENTS.md
git add "app/(saveMyDate)/save-my-date/design-proof" components/designs/proof/DesignProofPage.tsx
git commit -m "Open the circus's troupe on a page of its own, off production" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 11: Every check

- [ ] **Step 1: Run them**

```bash
npx tsc --noEmit
npx eslint .
npx prettier --check lib/designs components/designs hooks/useDesignRuntime.ts hooks/useNearScreen.ts "app/(saveMyDate)/save-my-date/design-proof" public/design-proof/design.json
npx vitest run
```

Expected: no output from the first two, `All matched files use Prettier code style!`, and every test passing. The full suite takes about 5 minutes.

- [ ] **Step 2: Make sure nobody else loads it**

```bash
git grep -lE "designs/|css-tree" -- '*.ts' '*.tsx' ':!lib/designs' ':!components/designs' ':!hooks/useDesignRuntime.ts'
```

Expected: exactly `app/(saveMyDate)/save-my-date/design-proof/page.tsx` and `page.test.tsx` next to it.

- [ ] **Step 3: Check the page against `docs/seo-guidelines.md`**

It is noindex, off the sitemap, linked from nowhere, and answers 404 on production. Write that in the PR.

---

### Task 12: One link for the phones

Only `main` and `staging` get a site (`vercel.json`), so a pull request has no link. One line gives this branch one. It is taken back in Task 14.

**Files:**
- Modify: `vercel.json`

- [ ] **Step 1: Ask the owner**

In a popup: pushing this branch, with one temporary setting that gives it its own link. It uses build minutes for each push. Go on only with a yes.

- [ ] **Step 2: Add the line**

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "git": {
    "deploymentEnabled": {
      "**": false,
      "main": true,
      "staging": true,
      "claude/invitation-design-packs": true
    }
  }
}
```

- [ ] **Step 3: Commit and push**

```bash
git add vercel.json
git commit -m "Give this branch a link while the proof is tried on phones" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -u origin claude/invitation-design-packs
```

- [ ] **Step 4: Get the link**

```bash
SHA=$(git rev-parse HEAD)
ID=$(gh api "repos/CodeGetItGR/storywall/deployments?sha=$SHA" --jq '.[0].id')
gh api "repos/CodeGetItGR/storywall/deployments/$ID/statuses" --jq '.[0] | [.state, .environment_url] | @tsv'
```

Expected, after a few minutes: `success` and an address. Check the page there: `curl -s -o /dev/null -w "%{http_code}" <address>/save-my-date/design-proof` answers `200`. On `401`, the host asks for a sign-in: tell the owner, and don't change that setting yourself.

- [ ] **Step 5: Run the browser check on it**

The command of Task 10, Step 5, with `<address>/save-my-date/design-proof`.
Expected: `all pass`.

---

### Task 13: On real phones

> **Changed on 27 December 2026.** The owner wants the whole circus on this link before the phone trial. Do `2026-12-27-invitation-designs-circus.md` first. Tasks 13 and 14 follow it, with its list of what differs.

An iPhone and an older Android phone, in the owner's and the designer's hands. Computers can't answer whether it is smooth there.

- [ ] **Step 1: Send the owner the link and this list, for them and the designer**

Tell them first what is known to differ from the designer's page:

- The lion's stars fly at the tap. In his page they fly about a second later.
- The stars have the design's three colours. In his page they have five.
- «Η νονά» and «ο νονός» are missing under the names: an event stores only the godparents' names today.
- The line under the heading can't be typed in yet.

| # | Do | You should see |
|---|---|---|
| 1 | Open the link and scroll down slowly | Sky, then a painted sheet with a ragged wet edge over it. The second sheet lies over the first. No gap and no straight line. The headings and names are clearly bold |
| 2 | Keep scrolling | The cards pop in. Each animal moves once by itself |
| 3 | Tap each animal | The tiger and the elephant jump, the horse rears up, the lion throws its hat and stars fly |
| 4 | Tap one many times, fast | It finishes, then starts again. It never sticks |
| 5 | Scroll up and down fast, also with the finger starting on an animal | It stays smooth, and the page always follows the finger |
| 6 | Add `?edit=1` to the address. Tap «Σταύρος» and type a longer name | The letters keep the design's look, and the keyboard doesn't hide them |
| 7 | Turn on Reduce Motion (iPhone) or Remove animations (Android), and reload | Nothing moves and nothing is missing |
| 8 | The designer: open his own page next to it | The same picture, apart from the four points above |

- [ ] **Step 2: Write down each answer with the phone's model**

In the overview plan, under *What the phones said*.

- [ ] **Step 3: Ask the owner for their yes**

In a popup, with the answers. **On a no, or a failed line:** find the cause, change the spec first, then this code. No other part starts.

---

### Task 14: After the yes

- [ ] **Step 1: Take the link back**

```bash
git checkout origin/staging -- vercel.json
git commit -m "Take back this branch's own link" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

- [ ] **Step 2: Open the PR into `staging`**

Ask before opening it. Title: `Invitation designs: the circus's troupe as a proof`. In the body: what it is, that nothing a host or guest sees changes, the page's address on staging, the phones' answers, and the SEO check of Task 11.

- [ ] **Step 3: Land it with the `landing-a-pr-on-staging` skill**

Not before the December release is on `main`: the owner wants this out of that release. The visual check shows 12 new pictures (three stories, two widths, two languages). Only the owner approves them. If anything else changed, the two stylesheet edits of Task 8 are the first place to look.
