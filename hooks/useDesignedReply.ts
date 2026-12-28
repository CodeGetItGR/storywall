import { createContext, type RefObject, useContext } from 'react';

export type DesignedReply = {
    // The box the form and then the thanks stand in.
    reply: RefObject<HTMLDivElement | null>;
    // Told of a reply that was sent, while the form is still on the page.
    onSent: (isYes: boolean) => void;
};

// The design made of files that a reply stands in, or null in any other look. The page makes the reply and the design draws
// around it, so neither can say it to the other.
export const DesignedReplyContext = createContext<DesignedReply | null>(null);

export const useDesignedReply = () => useContext(DesignedReplyContext);
