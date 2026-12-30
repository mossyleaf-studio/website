import { useApi } from './useApi.js';

const api = useApi();

export const orderRequests = (url) => ({
    hold: (pending) => api.hold(url, pending),
    save: (ids) => api.put(`${url}/order`, { ids }),
    publish: (saved) => api.publish(url, saved),
    refresh: () => api.refresh(url),
});
