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

// Small stars that fly out of an element and fall. They sit in the frame's own box for them (DesignRoot), over the design's
// elements and not among them: one more there, and its "section:last-child" would mean another. That box is always there. One
// that came and went would no longer leave the design its frame's last element, and the browser would style all of it anew.
export function throwStars(element: HTMLElement, { count = 20, at }: StarsOptions = {}): void {
    const sky = element.closest('.dz_frame')?.querySelector<HTMLElement>(':scope > .dz_sky');
    if (!sky) return;
    const box = element.getBoundingClientRect();
    const edges = sky.getBoundingClientRect();
    const x = (at?.x ?? box.left + box.width / 2) - edges.left;
    const styles = getComputedStyle(element);
    const down = Number.parseFloat(styles.getPropertyValue('--burst-y')) || FROM_Y;
    const y = (at?.y ?? box.top + (box.height * down) / 100) - edges.top;
    const many = Math.min(Math.max(Number.parseInt(styles.getPropertyValue('--burst-count'), 10) || count, 1), MOST);
    const colors = COLORS.map((name) => styles.getPropertyValue(name)).filter((color, index) => color || index < 3);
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
        const land = () => star.remove();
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
