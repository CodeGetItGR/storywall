import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';

import { withAppContext } from '@/.storybook/appContext';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SiteShell } from '@/components/site/shared/SiteShell';

// The boards' words, which the pages bring from their own messages.
const COPY = {
    el: {
        home: ['Ό,τι χρειάζεται να ξέρεις ', 'πριν ξεκινήσεις.'],
        product: ['Ό,τι θες να ξέρεις, ', 'πριν ξεκινήσεις.'],
        intro: 'Οι απαντήσεις στα πιο συχνά ερωτήματα για το StoryWall.',
        demo: 'Δες το demo',
        items: [
            {
                q: 'Χρειάζονται οι καλεσμένοι app ή εγγραφή;',
                a: 'Όχι. Σκανάρουν το QR με την κάμερα του κινητού και ανεβάζουν κατευθείαν από τον browser.',
            },
            {
                q: 'Ποιος βλέπει τις φωτογραφίες;',
                a: 'Μόνο εσύ. Ό,τι ανεβαίνει με το QR πάει στη δική σου Συλλογή, και δεν το βλέπουν οι άλλοι καλεσμένοι.',
            },
            { q: 'Χάνεται η ποιότητα, όπως στο Viber;', a: 'Όχι. Τα αρχεία δεν συμπιέζονται. Τα παίρνεις στην αρχική τους ποιότητα.' },
            {
                q: 'Πόσες φωτογραφίες και βίντεο μπορούν να ανεβούν;',
                a: 'Χιλιάδες. Ο χώρος εξαρτάται από το πακέτο που θα διαλέξεις, και κάθε καλεσμένος ανεβάζει έως 10 αρχεία τη φορά.',
            },
        ],
    },
    en: {
        home: ['Good to know ', 'before you start.'],
        product: ['Everything you want to know ', 'before you start.'],
        intro: 'Answers to the questions we hear most about StoryWall.',
        demo: 'See the demo',
        items: [
            { q: 'Do guests need an app or an account?', a: 'No. They scan with their phone camera and upload straight from the browser.' },
            {
                q: 'Who can see the photos?',
                a: "Only you. Everything uploaded with the QR code goes to your own gallery, and other guests don't see it.",
            },
            { q: 'Do photos lose quality, like on WhatsApp?', a: "No. Files aren't compressed. You get them in original quality." },
            {
                q: 'How many photos and videos can guests upload?',
                a: 'Thousands. Storage depends on your package, and each guest can upload up to 10 files at a time.',
            },
        ],
    },
};

function FaqOnPage({ size }: { size: 'home' | 'product' }) {
    const copy = COPY[useLocale() === 'el' ? 'el' : 'en'];
    const [plain, coloured] = copy[size];
    const isHome = size === 'home';

    return (
        <SiteShell footer={null} header={null} page={isHome ? 'home' : 'qr'}>
            <SiteFaq
                action={
                    isHome && (
                        <SiteButton arrow className="border border-black/12 min-[901px]:border-0" href="/demo" size="home" variant="secondary">
                            {copy.demo}
                        </SiteButton>
                    )
                }
                heading={
                    <>
                        {plain}
                        <SiteGradient>{coloured}</SiteGradient>
                    </>
                }
                intro={isHome && copy.intro}
                items={copy.items}
                size={size}
            />
        </SiteShell>
    );
}

const meta = {
    title: 'Site/Shared/Questions',
    component: FaqOnPage,
    decorators: [withAppContext],
    args: { size: 'home' },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof FaqOnPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const ProductPage: Story = { args: { size: 'product' } };

export const OneOpen: Story = {
    play: ({ canvasElement }) => canvasElement.querySelector('summary')?.click(),
};
