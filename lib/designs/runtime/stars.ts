// The last two only when the design sets them.
const COLORS = ['--burst-1', '--burst-2', '--burst-3', '--burst-4', '--burst-5'];
// How far down the element they come from, unless the design says (--burst-y: 80%).
const FROM_Y = 45;
// Whatever the design asks for: more would hold up a slow phone.
const MOST = 60;
const between = (from: number, to: number) => from + Math.random() * (to - from);

// count: how many, unless the design says (--burst-count: 26).
// at: where they come from, as a point on the screen. Without it, the middle of the element.
type StarsOptions = { count?: number; at?: { x: number; y: number } };

// Small stars that fly out of an element and fall. They sit in the design's frame, over its own elements and not among
// them: one more there, and its "section:last-child" would mean another. Nothing on them can be tapped.
export function throwStars(element: HTMLElement, { count = 20, at }: StarsOptions = {}): void {
    const frame = element.closest<HTMLElement>('.dz_frame');
    if (!frame) return;
    const box = element.getBoundingClientRect();
    const edges = frame.getBoundingClientRect();
    const x = (at?.x ?? box.left + box.width / 2) - edges.left;
    const styles = getComputedStyle(element);
    const down = Number.parseFloat(styles.getPropertyValue('--burst-y')) || FROM_Y;
    const y = (at?.y ?? box.top + (box.height * down) / 100) - edges.top;
    const many = Math.min(Math.max(Number.parseInt(styles.getPropertyValue('--burst-count'), 10) || count, 1), MOST);
    const colors = COLORS.map((name) => styles.getPropertyValue(name)).filter((color, index) => color || index < 3);
    // Cuts them at the design's edges: one that falls past its end would make the page longer.
    const sky = document.createElement('div');
    sky.style.cssText = 'position:absolute;inset:0;isolation:isolate;overflow:clip;pointer-events:none';
    frame.append(sky);
    for (let index = 0; index < many; index += 1) {
        const star = document.createElement('i');
        const size = between(10, 24);
        const angle = between(0, Math.PI * 2);
        const reach = between(70, 240);
        const toX = x + Math.cos(angle) * reach;
        const toY = y + Math.sin(angle) * reach * 0.8 - 60;
        star.className = 'dz_star';
        star.setAttribute('aria-hidden', 'true');
        star.style.cssText = `width:${size}px;height:${size}px;background:${colors[index % colors.length]}`;
        sky.append(star);
        const land = () => {
            star.remove();
            if (!sky.hasChildNodes()) sky.remove();
        };
        star.animate(
            [
                { transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 1 },
                { transform: `translate(${toX}px,${toY}px) rotate(${angle * 90}deg)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
                { transform: `translate(${toX}px,${toY + 260}px) rotate(${angle * 200}deg)`, opacity: 0 },
            ],
            { duration: between(1300, 2100), easing: 'cubic-bezier(.1,.8,.3,1)' },
        ).finished.then(land, land);
    }
}
