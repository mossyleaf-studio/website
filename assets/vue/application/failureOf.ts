import type { ApiError } from '../domain/apiError.ts';

export const failureOf = (error: unknown) => ((error as Partial<ApiError> | null)?.status === 429 ? 'tooMany' : 'other');
