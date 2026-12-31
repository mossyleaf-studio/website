import { useApi } from './useApi.ts';

const api = useApi();

export const orderRequests = <T>(url: string, check: (data: unknown) => T[] = (data) => data as T[]) => ({
    hold: (pending: () => boolean) => { api.hold(url, pending); },
    save: async (ids: string[]) => check(await api.put(`${url}/order`, { ids })),
    publish: (saved: T[]) => { api.publish(url, saved); },
    refresh: () => api.refresh(url),
});
