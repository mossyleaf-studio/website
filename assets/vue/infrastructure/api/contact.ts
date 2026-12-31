import { postJson } from '../http.ts';

export const requestMessage = (url: string, message: unknown) => postJson(url, message);
