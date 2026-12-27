import type { ReactNode } from 'react';

import type { AppPart } from '@/lib/designs/contract';
import type { DesignItem } from '@/lib/designs/values/types';

// What the app draws in each data-app of a section. In a list it is asked once for each item. Null or missing: the
// element isn't drawn. A component that decides that for itself is too late, and leaves its element empty.
export type DesignParts = Partial<Record<AppPart, (item?: DesignItem) => ReactNode>>;
