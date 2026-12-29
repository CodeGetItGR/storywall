type LinkPartProps = {
    href: string;
    // The word on the button.
    label: string;
    // Whose map or website it is. Only read aloud: the buttons of a page all look the same.
    place: string;
};

// A place's button that opens its map or its website. Whoever draws it says so only when there is one to open.
export function LinkPart({ href, label, place }: LinkPartProps) {
    return (
        <a href={href} target="_blank" rel="noopener" aria-label={place ? `${label}, ${place}` : undefined} data-part="button" className="dz_button">
            {label}
        </a>
    );
}
