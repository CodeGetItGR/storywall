'use client';

import { type ChangeEvent, useCallback } from 'react';

import { SetupIcon } from '@/components/feed/setup/SetupIcon';
import { ERROR_TEXT, PHOTO_BUTTON } from '@/components/feed/setup/setupStyles';
import { MediaFileInput } from '@/components/ui/MediaFileInput';
import { PHOTO_ACCEPT } from '@/lib/invitation/photoUpload';
import { cn } from '@/lib/utils';

type SetupPhotoButtonProps = {
    // What the button says, and its whole name when that isn't enough.
    text: string;
    label?: string;
    icon?: string;
    problem?: string | null;
    disabled?: boolean;
    // A plain underlined text, once there is a photo to change.
    plain?: boolean;
    onPick: (file: File) => void;
};

// The button that opens the device's photos. The file input itself takes the tap and the keyboard.
export function SetupPhotoButton({
    text,
    label,
    icon = '/icons/sections/photo.svg',
    problem,
    disabled,
    plain = false,
    onPick,
}: SetupPhotoButtonProps) {
    const change = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            // The same file can be picked again after a failure.
            event.target.value = '';
            if (file) onPick(file);
        },
        [onPick],
    );

    return (
        <div className="min-w-0">
            <label
                className={
                    plain
                        ? 'inline-flex min-h-11 cursor-pointer items-center rounded-md font-semibold underline underline-offset-4 focus-within:outline-2 focus-within:outline-(--marketing-focus-ring) has-disabled:opacity-50'
                        : PHOTO_BUTTON
                }
            >
                <MediaFileInput accept={PHOTO_ACCEPT} onChange={change} disabled={disabled} aria-label={label ?? text} className="sr-only" />
                {!plain && <SetupIcon src={icon} alt={text} className="size-7.5" />}
                <span className="wrap-anywhere">{text}</span>
            </label>
            {problem && (
                <p role="alert" className={cn(ERROR_TEXT, 'mt-1')}>
                    {problem}
                </p>
            )}
        </div>
    );
}
