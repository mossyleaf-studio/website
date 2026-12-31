export function keepTyped(form, sent, stored) {
    if (typeof form === 'string') return form === sent ? stored : form;
    return Object.fromEntries(Object.keys(form).map((key) => [key, keepTyped(form[key], sent[key], stored[key])]));
}
