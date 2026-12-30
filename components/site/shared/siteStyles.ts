// The page's content column: the boards' width (SiteShell sets --site-w), 16px from the sides on a small screen.
export const SITE_WRAP = 'mx-auto w-[min(var(--site-w),100%-32px)]';

// The headings' font.
export const SITE_SERIF = "[font-family:Georgia,'Noto_Serif','Times_New_Roman',serif]";

// Coral to gold, painted inside the letters of a heading.
export const SITE_GRADIENT_TEXT = 'bg-[linear-gradient(90deg,#f26c6e,#ffb347)] bg-clip-text text-transparent';

// A small link that is easy to hit: it answers a little around its words too. On an element that has a position.
export const SITE_TAP = "after:absolute after:-inset-2 after:content-['']";

export const SITE_FOCUS = 'outline-offset-3 outline-[#f26c6e] focus-visible:outline-2';
