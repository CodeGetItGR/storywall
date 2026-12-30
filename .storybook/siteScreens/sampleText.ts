import type { Locale } from '@/i18n/config';

// The people and words on the app screens the landing pages show, in both languages. Greek and English follow the
// designer's own samples (LandingSocialFeedHero.stories.tsx and the English pages) where they have them.

const el = {
    couple: 'Νεφέλη & Ορέστης',
    child: 'Ελπίδα',
    place: 'Κτήμα Ελιά, Αθήνα',
    estate: 'Κτήμα Ελιά',
    church: 'Εκκλησία',
    ceremony: 'Τελετή',
    reception: 'Δεξίωση',
    roles: { family: 'Συγγενείς', maidOfHonor: 'Κουμπάρα', bride: 'Νύφη' },
    people: {
        me: 'Άννα Βέργου',
        bride: 'Νεφέλη Αντωνίου',
        groom: 'Ορέστης Παπαδάκης',
        maidOfHonor: 'Δανάη Μιχαήλ',
        relative: 'Μαρία Κωστή',
        katerina: 'Κατερίνα Αντωνίου',
        dimitris: 'Δημήτρης Αντωνίου',
        ioanna: 'Ιωάννα Λύρα',
        andreas: 'Ανδρέας',
        nefeli: 'Νεφέλη',
    },
    posts: {
        danceComments: ['Να είναι η ζωή σας γεμάτη τέτοιες στιγμές. ✨', 'Να την προσέχεις όπως τη βλέπεις τώρα. Αυτό μόνο θέλω. 🤍'],
        party: 'Αυτό το βράδυ το περιμέναμε καιρό. Και ναι… άξιζε κάθε λεπτό. 🥂',
        church: 'Αυτή εδώ την έβγαλα εγώ! Τέλεια φωτογραφία …σαν μοντέλα είστε! 😍',
        churchComments: ['Και την πέτυχες τέλεια. 🥹', 'Εδώ είστε άψογοι. ✨'],
        blackAndWhite: 'Έχω κι εγώ μία από εκείνη τη στιγμή… και νομίζω τα λέει όλα. 🤍… είστε όντως πανέμορφο ζευγάρι 🔥😍',
        blackAndWhiteComments: ['Από τις αγαπημένες μου φωτογραφίες. 🥹', 'Αυτή τη στιγμή θα τη θυμάμαι πάντα. 🤍'],
        airport: 'Back to reality… αλλά με τις καλύτερες αναμνήσεις στις βαλίτσες. ✈️🤍',
        airportComments: ['Και λίγο πιο πολλές βαλίτσες απ’ όσες φύγαμε. 😏', 'Σας περιμένουμε…θέλουμε όλες τις λεπτομέρειες. 🫶'],
        text: 'Λίγη τέχνη, λίγη βόλτα και πολύ “μαζί”. 🤍',
    },
    replies: {
        // The guests who wrote something, then the rest.
        wrote: [
            ['Ανδρέας Βλαχόπουλος', 'Ορέστη, ετοιμάσου… θα γίνει χαμός! 😎'],
            ['Άννα Πετρίδου', 'Θα είμαστε όλοι εκεί! Ανυπομονούμε ❤️'],
            ['Νάντια Ευθυμίου', 'Με μεγάλη χαρά, θα είμαστε εκεί!'],
            ['Στέλιος Ράπτης', 'Θα είμαστε εκεί και οι τέσσερις!'],
        ],
        coming: [
            'Βασιλική Οικονόμου',
            'Γιώργος Λάμπρου',
            'Δανάη Μιχαήλ',
            'Δήμητρα Σωτηρίου',
            'Δημήτρης Αντωνίου',
            'Θεοδώρα Βέργου',
            'Ιωάννα Λύρα',
            'Κατερίνα Αντωνίου',
            'Μαρία Δήμου',
            'Μαρία Κωστή',
            'Μελίνα Δελή',
            'Πέτρος Λάμπρου',
            'Χρήστος Μανωλάκης',
        ],
        declined: ['Αλέξανδρος Μάρκου', 'Ανδρέας Βέργος', 'Γιώργος Βέργος', 'Νίκος Λύρας'],
        declinedNote: 'Δυστυχώς δεν θα μπορέσω να είμαι μαζί σας.',
    },
    // The server's own labels (guestwall-be, report.category.*).
    report: { coming: 'Θα έρθουν', declined: 'Δεν θα έρθουν' },
    wishes: [
        ['Μελίνα Δελή', 'Να κρατήσετε για πάντα αυτή τη λάμψη στα μάτια σας. ❤️ Εύχομαι κάθε ευτυχία στη νέα σας ζωή'],
        ['Χρήστος Μανωλάκης', 'Σας εύχομαι υγεία, αγάπη και πολλές στιγμές που θα θυμάστε και θα γελάτε για χρόνια'],
        ['Δήμητρα Σωτηρίου', 'Να γεμίσετε τη ζωή σας ταξίδια, γέλια, φίλους και αμέτρητες όμορφες αναμνήσεις.'],
        ['Νάντια Ευθυμίου', 'Να έχετε υγεία, αγάπη και ανθρώπους γύρω σας που να χαίρονται πάντα με τη χαρά σας.'],
        ['Άννα Πετρίδου', 'Να έχετε μια ζωή γεμάτη αγάπη, όμορφες στιγμές και ένα σπίτι πάντα γεμάτο χαμόγελα.'],
    ],
};

type Widen<T> = T extends string ? string : T extends readonly (infer Item)[] ? Widen<Item>[] : { [Key in keyof T]: Widen<T[Key]> };
export type SampleText = Widen<typeof el>;

const en: SampleText = {
    couple: 'Chloe & James',
    child: 'Hope',
    place: 'Ktima Elia, Athens',
    estate: 'Ktima Elia',
    church: 'Church',
    ceremony: 'Ceremony',
    reception: 'Reception',
    roles: { family: 'Family', maidOfHonor: 'Maid of honor', bride: 'Bride' },
    people: {
        me: 'Anna Vernon',
        bride: 'Chloe Anderson',
        groom: 'James Parker',
        maidOfHonor: 'Dana Mitchell',
        relative: 'Maria Carter',
        katerina: 'Kate Anderson',
        dimitris: 'David Anderson',
        ioanna: 'Joanna Lyle',
        andreas: 'Andrew',
        nefeli: 'Chloe',
    },
    posts: {
        danceComments: [
            'May your life be full of moments like this one. ✨',
            "Look after her the way you're looking at her now. That's all I ask. 🤍",
        ],
        party: 'We waited so long for this night. And yes… worth every minute. 🥂',
        church: 'I took this one! Perfect shot… you two look like models! 😍',
        churchComments: ['And you nailed it. 🥹', 'You both look flawless here. ✨'],
        blackAndWhite: 'I have one from that moment too… I think it says it all. 🤍 You really are a beautiful couple 🔥😍',
        blackAndWhiteComments: ['One of my favorite photos. 🥹', "I'll remember this moment forever. 🤍"],
        airport: 'Back to reality… but with the best memories in our suitcases. ✈️🤍',
        airportComments: ['And a few more suitcases than we left with. 😏', "Can't wait to see you… we want every detail. 🫶"],
        text: 'A little art, a little wandering and a lot of "us". 🤍',
    },
    replies: {
        wrote: [
            ['Andrew Vaughan', "James, get ready… it's going to be wild! 😎"],
            ['Anna Peters', "We'll all be there! Can't wait ❤️"],
            ['Nadia Evans', "With great joy, we'll be there!"],
            ['Stephen Reed', 'All four of us will be there!'],
        ],
        coming: [
            'Victoria Owens',
            'George Lambert',
            'Dana Mitchell',
            'Diana Summers',
            'David Anderson',
            'Theodora Vernon',
            'Joanna Lyle',
            'Kate Anderson',
            'Maria Dean',
            'Maria Carter',
            'Melanie Dale',
            'Peter Lambert',
            'Chris Manning',
        ],
        declined: ['Alexander Marsh', 'Andrew Vernon', 'George Vernon', 'Nick Lyle'],
        declinedNote: "Sadly I won't be able to be with you.",
    },
    report: { coming: 'Attending', declined: 'Not attending' },
    wishes: [
        ['Melanie Dale', 'May you keep that sparkle in your eyes forever. ❤️ Wishing you every happiness in your new life'],
        ['Chris Manning', "Wishing you health, love and many moments you'll remember and laugh about for years"],
        ['Diana Summers', 'May your life be full of travel, laughter, friends and countless good memories.'],
        ['Nadia Evans', 'Wishing you health, love and people around you who share in your joy, always.'],
        ['Anna Peters', 'May you have a life full of love, beautiful moments and a home always filled with smiles.'],
    ],
};

export const SAMPLE_TEXT: Record<Locale, SampleText> = { el, en };
