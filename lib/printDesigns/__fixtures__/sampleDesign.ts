import type { ResolveContext } from '@/lib/printDesigns/bindings';
import type { PrintGraduate } from '@/lib/printDesigns/document';

export const SAMPLE_GRADUATES: PrintGraduate[] = [
    { id: 'g-maria', ticked: true, name: 'Μαρία Παπαδοπούλου', degree: 'Νομική', university: 'ΕΚΠΑ', photo: { kind: 'media', mediaId: 'm1' } },
    { id: 'g-nikos', ticked: true, name: 'Νίκος Γεωργίου', degree: 'Πληροφορική', university: 'ΑΠΘ', photo: { kind: 'media', mediaId: 'm2' } },
    { id: 'g-eleni', ticked: false, name: 'Ελένη Κωνσταντίνου', degree: 'Ιατρική', university: 'ΕΚΠΑ' },
    { id: 'g-giorgos', ticked: true, name: 'Γιώργος Αλεξίου', degree: 'Οικονομικά', university: 'ΟΠΑ', photo: { kind: 'media', mediaId: 'm4' } },
    { id: 'g-sofia', ticked: true, name: 'Σοφία Δημητρίου', degree: 'Αρχιτεκτονική', university: 'ΕΜΠ', photo: { kind: 'media', mediaId: 'm5' } },
    { id: 'g-anna', ticked: true, name: 'Άννα Ιωάννου', degree: 'Ψυχολογία', university: 'ΠΑΠΕΙ', photo: { kind: 'media', mediaId: 'm6' } },
];

export const SAMPLE_CONTEXT: ResolveContext = { title: 'Αποφοίτηση 2026', year: '2026' };

// Photos as they are stored: 4000 × 3000 at orientation 6 is a portrait phone photo.
export const SAMPLE_PHOTOS = {
    'media:m1': { width: 2560, height: 1920, orientation: 1 },
    'media:m2': { width: 2560, height: 1707, orientation: 1 },
    'media:m4': { width: 4000, height: 3000, orientation: 6 },
    'media:m5': { width: 800, height: 600, orientation: 1 },
    'media:m6': { width: 2560, height: 2560, orientation: 1 },
} as const;
