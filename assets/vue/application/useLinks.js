import { ref } from 'vue';
import { createLink, deleteLink, linkOrder, loadLinks, updateLink } from '../infrastructure/api/links.js';
import { orderQueue } from './orderQueue.js';

const links = ref([]);
const saveOrder = orderQueue(linkOrder, links);

export function useLinks() {
    return {
        links,
        load: () => loadLinks(links),
        create: createLink,
        edit: updateLink,
        remove: deleteLink,
        reorder: saveOrder,
    };
}
