import { watch } from 'vue';
import { sessionExpired } from '../infrastructure/http.js';

export const redirectWhenSessionExpires = () => watch(sessionExpired, () => window.location.assign('/login'), { flush: 'sync' });
