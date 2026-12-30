import type { KeyframesMove } from '@/lib/site/motion/keyframes';

import * as events from './events';
import * as feed from './feed';
import * as host from './host';
import * as icons from './icons';
import * as lines from './lines';
import * as qr from './qr';
import * as rsvp from './rsvp';

const MOVES = { ...events, ...feed, ...host, ...icons, ...lines, ...qr, ...rsvp };
type Moves = typeof MOVES;

// A movement of the Social Feed page by name, with what it needs: 'POST_ZOOM', ['commentIn', 10]. Only the name goes to
// the browser with the page; the steps are in the script.
export type FeedPlay = {
    [Name in keyof Moves]: Moves[Name] extends KeyframesMove
        ? Name
        : Moves[Name] extends (...needs: infer Needs) => KeyframesMove
          ? readonly [Name, ...Needs]
          : never;
}[keyof Moves];

export function feedMove(play: FeedPlay): KeyframesMove {
    if (typeof play === 'string') return MOVES[play];
    const [name, ...needs] = play;
    return (MOVES[name] as (...needs: unknown[]) => KeyframesMove)(...needs);
}
