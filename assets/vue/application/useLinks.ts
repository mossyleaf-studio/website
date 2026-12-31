import { ref } from 'vue';
import { createLink, deleteLink, linkOrder, loadLinks, updateLink } from '../infrastructure/api/links.ts';
import { orderQueue } from './orderQueue.ts';
import type { Link } from '../domain/contentTypes.ts';

const links = ref<Link[]>([]);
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
