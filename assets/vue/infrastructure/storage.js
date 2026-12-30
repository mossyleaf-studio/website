export const read = (key) => {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
};

export const write = (key, value) => {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        return false;
    }
    return true;
};

export const erase = (...keys) => {
    try {
        keys.forEach((key) => window.localStorage.removeItem(key));
    } catch {
        return false;
    }
    return true;
};
