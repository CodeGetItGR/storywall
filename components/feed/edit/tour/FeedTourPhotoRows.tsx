'use client';

import { Camera, Minus, Move, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';
import type { FeedTourPhotoTool } from '@/lib/feedEditTour';

type Tool = { icon: ReactNode; label: string };

// The feed tour's photos step: each photo tool the page has, drawn as edit mode draws it, with its name.
export function FeedTourPhotoRows({ tools }: { tools: readonly FeedTourPhotoTool[] }) {
    const t = useTranslations('InvitationEditor.photos');
    const rows: Record<FeedTourPhotoTool, Tool> = {
        change: { icon: <Camera aria-hidden="true" />, label: t('change') },
        delete: { icon: <Trash2 aria-hidden="true" />, label: t('gallery.delete') },
        move: { icon: <Move aria-hidden="true" />, label: t('move') },
        zoomIn: { icon: <Plus aria-hidden="true" />, label: t('zoomIn') },
        zoomOut: { icon: <Minus aria-hidden="true" />, label: t('zoomOut') },
        // The empty gallery's own camera.
        addPhotos: { icon: <Camera aria-hidden="true" />, label: t('gallery.add') },
    };

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            {tools.map((tool) => (
                <EditorTourToolRow key={tool} icon={rows[tool].icon} label={rows[tool].label} />
            ))}
        </ul>
    );
}
