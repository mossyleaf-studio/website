import type { Address, CartLine, PlacedOrder, Reservation } from '../../domain/salesTypes.ts';
import { getJson, postJson } from '../http.ts';
import { checked } from '../payloadGuards.ts';
import { isOrderStatus, isQuote } from '../shopGuards.ts';

export const requestQuote = async (url: string, request: unknown) => checked(isQuote)(await postJson(url, request));

export const requestReservation = async (url: string, cart: string, lines: readonly CartLine[]) => await postJson(url, { cart, lines }) as Reservation;

export const requestOrder = async (url: string, order: unknown) => await postJson(url, order) as PlacedOrder;

export const requestAddresses = async (url: string, query: string) => await postJson(url, { query }) as { suggestions: Address[] } | null;

export const requestOrderStatus = async (url: string) => checked(isOrderStatus)(await getJson(url));
