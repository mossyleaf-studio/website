import { ApiError } from '../domain/apiError.ts';

export const failureOf = (error: unknown) => (error instanceof ApiError && error.status === 429 ? 'tooMany' : 'other');
