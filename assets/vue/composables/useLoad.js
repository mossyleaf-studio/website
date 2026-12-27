import { ref } from 'vue';

export function useLoad(load) {
    const loaded = ref(false);
    const failed = ref(false);
    function fetch() {
        failed.value = false;
        load().then(() => { loaded.value = true; }, () => { failed.value = true; });
    }
    fetch();
    return { loaded, failed, fetch };
}
