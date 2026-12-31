interface Window {
    Turbo?: { visit: (url: string, options: { action: 'replace' }) => void; navigator: { currentVisit?: { scrolled: boolean } } };
}

interface DocumentEventMap {
    'turbo:before-render': CustomEvent<{ newBody: HTMLElement }>;
}
