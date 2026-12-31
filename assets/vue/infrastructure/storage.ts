export const read = (key: string) => {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
};

export const write = (key: string, value: string) => {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        return false;
    }
    return true;
};

export const erase = (...keys: string[]) => {
    try {
        keys.forEach((key) => { window.localStorage.removeItem(key); });
    } catch {
        return false;
    }
    return true;
};
