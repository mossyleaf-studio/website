import { ref } from 'vue';
import { artworkOrder, deleteArtwork, featureArtwork, loadArtworks, unfeatureArtwork, updateArtwork, uploadArtwork } from '../infrastructure/api/artworks.ts';
import { orderQueue } from './orderQueue.ts';
import type { Artwork } from '../domain/contentTypes.ts';

const artworks = ref<Artwork[]>([]);
const saveOrder = orderQueue(artworkOrder, artworks);

function replace(saved: Artwork) {
    artworks.value = artworks.value.map((artwork) => (artwork.id === saved.id ? saved : artwork));
    return saved;
}

export function useArtworks() {
    return {
        artworks,
        load: () => loadArtworks(artworks),
        upload: uploadArtwork,
        describe: async (id: string, body: unknown) => replace(await updateArtwork(id, body)),
        feature: async (id: string) => {
            artworks.value = await featureArtwork(id);
        },
        unfeature: async (id: string) => replace(await unfeatureArtwork(id)),
        remove: deleteArtwork,
        reorder: saveOrder,
    };
}
