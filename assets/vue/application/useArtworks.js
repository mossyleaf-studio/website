import { ref } from 'vue';
import { artworkOrder, deleteArtwork, featureArtwork, loadArtworks, unfeatureArtwork, updateArtwork, uploadArtwork } from '../infrastructure/api/artworks.js';
import { orderQueue } from './orderQueue.js';

const artworks = ref([]);
const saveOrder = orderQueue(artworkOrder, artworks);

function replace(saved) {
    artworks.value = artworks.value.map((artwork) => (artwork.id === saved.id ? saved : artwork));
    return saved;
}

export function useArtworks() {
    return {
        artworks,
        load: () => loadArtworks(artworks),
        upload: uploadArtwork,
        describe: async (id, body) => replace(await updateArtwork(id, body)),
        feature: async (id) => {
            artworks.value = await featureArtwork(id);
        },
        unfeature: async (id) => replace(await unfeatureArtwork(id)),
        remove: deleteArtwork,
        reorder: saveOrder,
    };
}
