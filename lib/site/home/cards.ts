import type { ReplyCardCopy } from '@/components/site/home/ReplyCard';
import type { SongCardCopy } from '@/components/site/home/SongCard';

type Read<Key extends string> = (key: Key) => string;

// The words of the small cards two scenes share, from SiteHome.feed.
export function homeSong(t: Read<`song.${keyof SongCardCopy}`>): SongCardCopy {
    return {
        date: t('song.date'),
        month: t('song.month'),
        time: t('song.time'),
        clock: t('song.clock'),
        text: t('song.text'),
        ago: t('song.ago'),
        action: t('song.action'),
    };
}

export function homeReply(t: Read<`reply.${keyof ReplyCardCopy}`>): ReplyCardCopy {
    return { name: t('reply.name'), ago: t('reply.ago'), answer: t('reply.answer') };
}
