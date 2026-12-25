import { test as base } from '@playwright/test';
import { watchFocus } from './focus.js';

export { expect } from '@playwright/test';

export const test = base.extend({
    context: async ({ context }, use) => {
        const focus = await watchFocus(context);
        await use(context);
        await focus.expectKept();
    },
    reservations: [
        async ({ request }, use) => {
            await request.delete('/_fake/reservations');
            await use();
            await request.delete('/_fake/reservations');
        },
        { auto: true },
    ],
});
