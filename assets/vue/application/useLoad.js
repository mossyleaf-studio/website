import { ref } from 'vue';

export function useLoad(load) {
    const loaded = ref(false);
    const failed = ref(false);
    const loading = ref(false);
    function fetch() {
        loading.value = true;
        return load()
            .then(() => { loaded.value = true; failed.value = false; }, () => { failed.value = true; })
            .finally(() => { loading.value = false; });
    }
    fetch();
    return { loaded, failed, loading, fetch };
}
