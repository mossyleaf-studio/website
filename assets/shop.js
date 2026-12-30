import '@hotwired/turbo';
import { createApp, effectScope } from 'vue';
import '@fontsource/huninn/latin-ext-400.css';
import '@fontsource/huninn/latin-400.css';
import '@fontsource-variable/quicksand/wght.css';
import './styles/site/tokens.css';
import './styles/site/shop.css';
import './styles/site/markdown.css';
import './vue/presentation/composables/progressBar.js';
import ShopApp from './vue/presentation/site/ShopApp.vue';
import { createSiteI18n } from './vue/i18n/site.js';
import { useCart } from './vue/application/useCart.js';
import { usePlacedOrder } from './vue/application/usePlacedOrder.js';
import { useReservation } from './vue/application/useReservation.js';

const ANNOUNCE_DELAY = 150;
const { cart, reservation, placedOrder } = effectScope(true).run(() => {
    const cart = useCart();
    const reservation = useReservation(cart);

    return { cart, reservation, placedOrder: usePlacedOrder(cart, reservation) };
});
let app = null;

function mount() {
    const content = document.getElementById('site-content');
    const root = document.getElementById('shop');
    if (!content || !root) return null;
    const { layout, data } = JSON.parse(content.textContent);
    document.documentElement.lang = layout.locale;
    reservation.load(layout.reservationUrl);
    app = createApp(ShopApp, { layout, data }).use(createSiteI18n(layout.locale)).provide('cart', cart).provide('reservation', reservation).provide('placedOrder', placedOrder);
    app.mount(root);
    return root;
}

function unmount(event) {
    const style = event.detail.newBody.ownerDocument.documentElement.getAttribute('style');
    if (style === null) document.documentElement.removeAttribute('style');
    else document.documentElement.setAttribute('style', style);
    app?.unmount();
    app = null;
}

function arrive(root) {
    root.setAttribute('tabindex', '-1');
    root.focus({ preventScroll: true });
    root.addEventListener('blur', () => root.removeAttribute('tabindex'), { once: true });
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
    reservation.load();
});
mount();
document.addEventListener('turbo:before-render', unmount);
document.addEventListener('turbo:render', () => {
    const root = mount();
    if (root) arrive(root);
});
