import { createApp } from 'vue';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import AdminShell from './vue/presentation/admin/AdminShell.vue';
import { router } from './vue/presentation/admin/router.ts';
import { i18n } from './vue/i18n/index.ts';
import { watchMotion } from './vue/presentation/composables/sharedMotion.ts';
import { redirectWhenSessionExpires } from './vue/application/signInRedirect.ts';

watchMotion();
redirectWhenSessionExpires();

createApp(AdminShell).use(i18n).use(router).mount('#app');
