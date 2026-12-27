type MapPartProps = {
    href: string;
    // The word on the button.
    label: string;
    // Whose map it is. Only read aloud: the buttons of a page all look the same.
    place: string;
};

// A place's map button. Whoever draws it says so only when there is a map to open.
export function MapPart({ href, label, place }: MapPartProps) {
    return (
        <a href={href} target="_blank" rel="noopener" aria-label={`${label}, ${place}`} data-part="button" className="dz_button">
            {label}
        </a>
    );
}
