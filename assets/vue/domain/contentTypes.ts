export interface Image { url: string; width: number; height: number }

export interface Typeface { family: string; weight: number; stylesheet: string }

export interface Texts {
    studioName: string;
    intro: string;
    metaDescription: string;
    searchTitle: string;
    homeNoteTitle: string;
    homeNoteText: string;
    aboutTitle: string;
    aboutText: string;
    galleryTitle: string;
    introFr: string;
    metaDescriptionFr: string;
    searchTitleFr: string;
    aboutTitleFr: string;
    aboutTextFr: string;
    galleryTitleFr: string;
    announcement: string;
    announcementFr: string;
    priceNote: string;
    priceNoteFr: string;
    logo: Image | null;
    headingFont: Typeface | null;
    bodyFont: Typeface | null;
}

export interface Artwork { id: string; url: string; alt: string; altFr: string; width: number; height: number; featured: boolean }

export interface Link { id: string; title: string; titleFr: string; description: string; descriptionFr: string; url: string; tape: string }

export interface LegalPage { kind: string; text: string; textFr: string; updatedAt: string | null; preview: Record<string, string> }

export interface Convention {
    id: string;
    name: string;
    place: string;
    startsOn: string;
    endsOn: string;
    url: string | null;
    note: string;
    noteFr: string;
    upcoming: boolean;
    shown: boolean;
    sourced: boolean;
}

export interface Publication {
    page: string | null;
    publishedAt: string | null;
    publishedBy: string | null;
    pendingChanges: boolean;
    open: boolean;
    preview: { shop: Record<string, string>; about: Record<string, string>; note: string };
}

export interface ReadinessItem { key: string; state: string; count: number | null }

export interface Readiness { ready: boolean; items: ReadinessItem[] }

export interface Release {
    tag: string;
    publishedAt: string;
    sections: { title: string; items: { scope: string | null; subject: string; pullRequest: number | null }[] }[];
}

export interface Changelog { available: boolean; releases: Release[] }

export interface SessionUser { email: string; displayName: string; logoutToken: string; accountsUrl: string }
