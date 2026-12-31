export function imageForm(file: Blob) {
    const body = new FormData();
    body.append('image', file);
    return body;
}
