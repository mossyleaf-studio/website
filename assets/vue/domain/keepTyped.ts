export function keepTyped<T>(form: T, sent: T, stored: T): T {
    if (typeof form === 'string') return form === sent ? stored : form;
    return Object.fromEntries(Object.keys(form as object).map((key) => {
        const field = key as keyof T;
        return [key, keepTyped(form[field], sent[field], stored[field])];
    })) as T;
}
