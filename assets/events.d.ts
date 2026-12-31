interface DocumentEventMap {
    'turbo:before-render': CustomEvent<{ newBody: HTMLElement }>;
}
