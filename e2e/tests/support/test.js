import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend({
    reservations: [
        async ({ request }, use) => {
            await request.delete('/_fake/reservations');
            await use();
            await request.delete('/_fake/reservations');
        },
        { auto: true },
    ],
});
