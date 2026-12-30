import { createApp } from 'vue';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import AdminShell from './vue/presentation/admin/AdminShell.vue';
import { router } from './vue/presentation/admin/router.js';
import { i18n } from './vue/i18n/index.js';
import { watchMotion } from './vue/presentation/composables/sharedMotion.js';
import { redirectWhenSessionExpires } from './vue/application/signInRedirect.js';

watchMotion();
redirectWhenSessionExpires();

createApp(AdminShell).use(i18n).use(router).mount('#app');
