export const tick = <T>(ids: T[], id: T, checked: boolean): T[] => {
    if (!checked) return ids.filter((candidate) => candidate !== id);
    return ids.includes(id) ? ids : [...ids, id];
};

export function headState<T>(ids: T[], visible: T[]) {
    const ticked = visible.filter((id) => ids.includes(id)).length;
    if (ticked === 0) return false;
    return ticked === visible.length ? true : 'indeterminate';
}

export const tickAll = <T>(ids: T[], visible: T[], checked: boolean): T[] => (checked ? [...new Set([...ids, ...visible])] : ids.filter((id) => !visible.includes(id)));

export const keepVisible = <T>(ids: T[], visible: T[]) => ids.filter((id) => visible.includes(id));
