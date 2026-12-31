export function ignoreUnavailable(event: Event, unavailable: unknown) {
    if (!unavailable) return;
    event.preventDefault();
    event.stopImmediatePropagation();
}
