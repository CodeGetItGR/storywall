import { PROOF_EVENT } from '@/components/designs/proof/proofEvent';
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
        [parents.data.parentA.name, parents.data.parentB.name] = PROOF_EVENT.parents;
    }
    if (godparents.type === 'godparents') {
        godparents.data.godparents = PROOF_EVENT.godparents.map((name) => ({ id: newId(), name }));
    }
    return { schemaVersion: 1, themeId: 'proof', overrides: {}, sections: [parents, godparents] };
}
