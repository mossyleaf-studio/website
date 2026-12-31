import { watch } from 'vue';
import { sessionExpired } from '../infrastructure/http.ts';

export const redirectWhenSessionExpires = () => watch(sessionExpired, () => { window.location.assign('/login'); }, { flush: 'sync' });
