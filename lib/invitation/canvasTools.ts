import type { ReactNode } from 'react';

import type { LinkElement } from '@/lib/invitation/addedElements';
import type { ContactLinkTarget } from '@/lib/invitation/contactLinks';
import type { InvitationElement } from '@/lib/invitation/elements';
import type { LinkButtonTarget } from '@/lib/invitation/linkButtons';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import type { PhotoFieldSlot, PhotoSlot } from '@/lib/invitation/photoSlots';
import type { ImageRef } from '@/lib/invitation/primitives';
import type { SectionDecoration } from '@/lib/invitation/sections';

// What the editor draws inside the invitation besides its texts: the drag handles
// and the custom section arrows. The renderer leaves a place for each one, so it
// never imports the editor and guests get none of it.
export type CanvasTools = {
    // Inside a spacer, an added image or a photo frame.
    element?: (element: InvitationElement) => ReactNode;
    // Inside a section's decoration.
    decoration?: (sectionId: string, decoration: SectionDecoration) => ReactNode;
    // Under a family section's decoration, or in its place when there is none: which of the
    // theme's elements it shows (an admin's theme editor).
    decorationSlot?: (sectionId: string, decoration: SectionDecoration | undefined) => ReactNode;
    // On the main illustration and the ceremony icon: their size (an admin's theme editor).
    art?: (slot: 'main' | 'ceremonyIcon', scale: number) => ReactNode;
    // Around one item of a custom section.
    customItem?: (sectionId: string, elements: readonly InvitationElement[], item: InvitationElement, content: ReactNode) => ReactNode;
    // On a photo the host can add or replace. An empty slot is drawn only when this is set.
    photo?: (slot: PhotoSlot, hasPhoto: boolean) => ReactNode;
    // On what a design made of files draws where a photo is missing: a small camera, so the drawing shows.
    photoArt?: (slot: PhotoFieldSlot) => ReactNode;
    // Over a person's photo, outside its shape so no shape cuts it off.
    personPhoto?: (slot: PhotoFieldSlot, hasPhoto: boolean, photo: ReactNode) => ReactNode;
    // Over a framed photo: move and zoom it.
    framePhoto?: (element: PhotoFrameElement) => ReactNode;
    // Admins: which frame and its effect. When set, a frame with no art yet shows as an empty box.
    frameSettings?: (element: PhotoFrameElement) => ReactNode;
    // Over the photo band's photo: move it up and down.
    photoBand?: (sectionId: string, imageY: number) => ReactNode;
    // In a gallery with no photos to show: add some. An empty gallery is drawn only when this is set.
    gallery?: (sectionId: string, images: readonly ImageRef[]) => ReactNode;
    // On a contact icon in edit mode: opens the popup with that one link (KAN-326). With it, all six icons show.
    contactLink?: (target: ContactLinkTarget, icon: ReactNode) => ReactNode;
    // On a stays or Places link button in edit mode: opens the popup with that one link, or the event note for a feed
    // place (KAN-326). It draws the button itself, with the page's classes and target.label as its text. With it, the
    // buttons show even while their link is empty. part: the name a design made of files has for the button, for its styles.
    linkButton?: (target: LinkButtonTarget, className: string, part?: string) => ReactNode;
    // On a link button a host added, in edit mode: it draws the button with its text typed on it, the popup with its
    // address and its ✕ (KAN-337). Guests get the plain link.
    linkElement?: (element: LinkElement) => ReactNode;
    // Between the columns of a custom section.
    columnBreak?: (sectionId: string, elements: readonly InvitationElement[], breakId: string) => ReactNode;
    // The editor shows every section at its saved height. Guests see it only where it is
    // part of the design (photos and the footer), as on the old published page.
    savedHeights?: boolean;
};
