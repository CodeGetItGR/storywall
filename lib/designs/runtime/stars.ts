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
    const styles = getComputedStyle(element);
    const colors = COLORS.map((name) => styles.getPropertyValue(name));
    // Cuts them at the design's edges: one that falls past its end would make the page longer.
    const sky = document.createElement('div');
    sky.style.cssText = 'position:absolute;inset:0;overflow:clip;pointer-events:none';
    root.append(sky);
    for (let index = 0; index < COUNT; index += 1) {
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
