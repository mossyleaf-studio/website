export const failureOf = (error) => (error?.status === 429 ? 'tooMany' : 'other');
