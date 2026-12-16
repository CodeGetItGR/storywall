'use client';

import { Camera, Minus, Move, MoveVertical, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';
import type { EditorTourPhotoTool } from '@/lib/invitation/editorTour';

type EditorTourPhotoRowsProps = {
    // The photo tools the open invitation has, in the order to list them.
    tools: readonly EditorTourPhotoTool[];
};

// The frame's size handle: a green dot, as on the canvas.
const sizeDot = <span aria-hidden="true" className="block h-[18px] w-[18px] rounded-full bg-[#5c9d8b] shadow-[0_3px_10px_rgba(0,0,0,0.28)]" />;

const ICONS: Record<EditorTourPhotoTool, ReactNode> = {
    change: <Camera aria-hidden="true" />,
    move: <Move aria-hidden="true" />,
    zoomIn: <Plus aria-hidden="true" />,
    zoomOut: <Minus aria-hidden="true" />,
    resize: sizeDot,
    band: <MoveVertical aria-hidden="true" />,
};

// The photos step: each photo tool's button with its name.
export function EditorTourPhotoRows({ tools }: EditorTourPhotoRowsProps) {
    const t = useTranslations('InvitationEditor');
    const labels: Record<EditorTourPhotoTool, string> = {
        change: t('photos.change'),
        move: t('photos.move'),
        zoomIn: t('photos.zoomIn'),
        zoomOut: t('photos.zoomOut'),
        resize: t('handles.resize'),
        band: t('photos.moveBand'),
    };

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            {tools.map((tool) => (
                <EditorTourToolRow key={tool} icon={ICONS[tool]} label={labels[tool]} />
            ))}
        </ul>
    );
}
