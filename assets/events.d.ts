interface Window {
    Turbo?: { visit: (url: string, options: { action: 'replace' }) => void };
}

interface DocumentEventMap {
    'turbo:before-render': CustomEvent<{ newBody: HTMLElement }>;
}
