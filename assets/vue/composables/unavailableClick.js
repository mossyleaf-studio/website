export function ignoreUnavailable(event, unavailable) {
    if (!unavailable) return;
    event.preventDefault();
    event.stopImmediatePropagation();
}
