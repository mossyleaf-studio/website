export function googleStylesheet(family: string) {
    return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@300;400;700&display=swap`;
}
