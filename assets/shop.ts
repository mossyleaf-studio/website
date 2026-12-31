import '@hotwired/turbo';
import { createApp, effectScope, type App } from 'vue';
import '@fontsource/huninn/latin-ext-400.css';
import '@fontsource/huninn/latin-400.css';
import '@fontsource-variable/quicksand/wght.css';
import './styles/site/tokens.css';
import './styles/site/shared.css';
import './styles/site/frame.css';
import './styles/site/home.css';
import './styles/site/listing.css';
import './styles/site/product.css';
import './styles/site/cart.css';
import './styles/site/pages.css';
import './styles/site/markdown.css';
import './vue/presentation/composables/progressBar.ts';
import ShopApp from './vue/presentation/site/ShopApp.vue';
import { createSiteI18n } from './vue/i18n/site.ts';
import { useCart } from './vue/application/useCart.ts';
import { usePlacedOrder } from './vue/application/usePlacedOrder.ts';
import { useReservation } from './vue/application/useReservation.ts';
import { CART, PLACED_ORDER, RESERVATION } from './vue/presentation/site/injections.ts';
import type { ShopContent } from './vue/domain/pageTypes.ts';

const ANNOUNCE_DELAY = 150;
const { cart, reservation, placedOrder } = effectScope(true).run(() => {
    const cart = useCart();
    const reservation = useReservation(cart);

    return { cart, reservation, placedOrder: usePlacedOrder(cart, reservation) };
}) as { cart: ReturnType<typeof useCart>; reservation: ReturnType<typeof useReservation>; placedOrder: ReturnType<typeof usePlacedOrder> };
let app: App | null = null;
let chosen: { url: string; control: string } | null = null;

function mount() {
    const content = document.getElementById('site-content');
    const root = document.getElementById('shop');
    if (!content || !root) return null;
    const { layout, data } = JSON.parse(content.textContent) as ShopContent;
    document.documentElement.lang = layout.locale;
    void reservation.load(layout.reservationUrl);
    app = createApp(ShopApp, { layout, data }).use(createSiteI18n(layout.locale)).provide(CART, cart).provide(RESERVATION, reservation).provide(PLACED_ORDER, placedOrder);
    app.mount(root);
    return root;
}

function unmount(event: CustomEvent<{ newBody: HTMLElement }>) {
    const style = event.detail.newBody.ownerDocument.documentElement.getAttribute('style');
    if (style === null) document.documentElement.removeAttribute('style');
    else document.documentElement.setAttribute('style', style);
    app?.unmount();
    app = null;
}

function rememberFilter(event: Event) {
    const { target, detail } = event as CustomEvent<{ url: string }>;
    const link = target instanceof Element ? target.closest('[data-filters] a') : null;
    chosen = link ? { url: detail.url, control: link.closest('details') ? '[data-filters] summary' : '[data-filters] nav a[aria-current]' } : null;
}

function filterControl() {
    const control = chosen?.url === location.href ? document.querySelector<HTMLElement>(chosen.control) : null;
    if (!document.documentElement.hasAttribute('data-turbo-preview')) chosen = null;
    return control;
}

function arrive(root: HTMLElement) {
    const control = filterControl();
    if (control) {
        control.focus({ preventScroll: true });
        const visit = window.Turbo?.navigator.currentVisit;
        if (visit) visit.scrolled = true;
        document.addEventListener('turbo:load', () => window.dispatchEvent(new Event('scroll')), { once: true });
    } else {
        root.setAttribute('tabindex', '-1');
        root.focus({ preventScroll: true });
        root.addEventListener('blur', () => root.removeAttribute('tabindex'), { once: true });
    }
    const announcer = document.getElementById('shop-announcer');
    if (!announcer) return;
    announcer.textContent = '';
    setTimeout(() => {
        announcer.textContent = document.title;
    }, ANNOUNCE_DELAY);
}

window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    reservation.refresh();
    void reservation.load();
});
mount();
document.addEventListener('turbo:click', rememberFilter);
document.addEventListener('turbo:before-render', unmount);
document.addEventListener('turbo:render', () => {
    const root = mount();
    if (root) arrive(root);
});
