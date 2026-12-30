import { getJson, postJson } from '../http.js';

export const requestQuote = (url, request) => postJson(url, request);

export const requestReservation = (url, cart, lines) => postJson(url, { cart, lines });

export const requestOrder = (url, order) => postJson(url, order);

export const requestAddresses = (url, query) => postJson(url, { query });

export const requestOrderStatus = (url) => getJson(url);
