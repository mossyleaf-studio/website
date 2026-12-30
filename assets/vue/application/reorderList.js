export async function reorderList(list, ids, save) {
    const before = list.value;
    list.value = ids.map((id) => before.find((item) => item.id === id));
    try {
        list.value = await save(ids);
    } catch (error) {
        list.value = before;
        throw error;
    }
}
