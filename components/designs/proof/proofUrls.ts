export const PROOF_FOLDER = '/design-proof';

// Where the page loads each picture from, by its id in the pack.
export const proofUrls = (files: Readonly<Record<string, string>>): Record<string, string> =>
    Object.fromEntries(Object.entries(files).map(([id, path]) => [id, `${PROOF_FOLDER}/${path}`]));
