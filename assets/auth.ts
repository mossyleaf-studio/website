import { createApp, type Component } from 'vue';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import LoginPage from './vue/presentation/auth/LoginPage.vue';
import { i18n } from './vue/i18n/index.ts';

const PAGES: Record<string, Component> = { LoginPage };

const root = document.getElementById('auth') as HTMLElement;
createApp(PAGES[root.dataset['component'] as string] as Component, JSON.parse(root.dataset['props'] as string) as Record<string, unknown>).use(i18n).mount(root);
