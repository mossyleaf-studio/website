import { postJson } from '../http.js';

export const requestMessage = (url, message) => postJson(url, message);
