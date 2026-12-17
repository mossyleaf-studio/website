import { openShop, closeShop } from './support/shop.mjs';

export default async (h) => {
    const { expect, signIn, visitor, shot, mails, clearMails } = h;
    await signIn();
    await openShop(h);
    await clearMails();

    const guest = await visitor();
    await guest.goto('/en/contact');
    await expect(guest.getByTestId('contact-links')).toBeVisible();
    await guest.getByTestId('contact-send').click({ force: true }).catch(() => {});
    await shot('01-contact-empty', guest);
    await guest.getByLabel('Your name').fill('Alix Dupont');
    await guest.getByLabel('Your email').fill('alix@example.test');
    await guest.getByLabel('Your message').fill('Do you make A5 cards?');
    await shot('02-contact-filled', guest);
    await guest.getByTestId('contact-send').click();
    await expect(guest.getByTestId('contact-sent')).toBeVisible();
    await shot('03-contact-sent', guest);

    await expect.poll(async () => (await mails()).length).toBe(1);
    const [mail] = await mails();
    expect(mail.To[0].Address).toBe('studio@mossyleaf.test');
    expect(mail.ReplyTo[0].Address).toBe('alix@example.test');
    const body = await (await fetch(`http://mailpit:8025/api/v1/message/${mail.ID}`)).json();
    expect(body.Text).toContain('Do you make A5 cards?');
    console.log(`mail ${mail.To[0].Address} reply-to ${mail.ReplyTo[0].Address}: ${mail.Subject}`);

    await closeShop(h);
};
