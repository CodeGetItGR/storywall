// Settles once the browser has the picture, or can't get it.
export function loadPicture(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('An opening picture did not load'));
        image.src = url;
    });
}
