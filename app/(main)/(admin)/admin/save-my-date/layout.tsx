import type { Metadata } from 'next';
import { type ReactNode } from 'react';

import { SaveMyDateAdminShell } from '@/components/admin/saveMyDate/SaveMyDateAdminShell';
import { NO_INDEX } from '@/lib/seo';

export const metadata: Metadata = { robots: NO_INDEX };

// The Save my date admin: its own menu, with a link back to the console.
export default function SaveMyDateAdminLayout({ children }: { children: ReactNode }) {
    return <SaveMyDateAdminShell>{children}</SaveMyDateAdminShell>;
}
