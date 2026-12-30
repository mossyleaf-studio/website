export function imageForm(file) {
    const body = new FormData();
    body.append('image', file);
    return body;
}
