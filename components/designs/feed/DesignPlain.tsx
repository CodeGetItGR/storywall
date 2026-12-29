import type { ReactNode } from 'react';

import { DesignSection } from '@/components/designs/DesignSection';
import type { DesignPack } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';

type DesignPlainProps = { pack: DesignPack; urls: Readonly<Record<string, string>>; lang: 'el' | 'en'; children: ReactNode };

const NOTHING: DesignValues = { texts: {}, items: [] };

// The app's own drawing of a section, on the sheet a design has for all it has no look for. The host's tools and the way
// to the section are the drawing's own, so the sheet knows neither what stands on it nor where that is saved.
export function DesignPlain({ children, ...design }: DesignPlainProps) {
    return <DesignSection {...design} name="plain" values={NOTHING} ctx={{}} parts={{ content: () => children }} />;
}
