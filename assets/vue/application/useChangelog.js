import { ref } from 'vue';
import { getChangelog } from '../infrastructure/api/changelog.js';
import { useLoad } from './useLoad.js';

export function useChangelog() {
    const changelog = ref(null);
    const { failed, fetch } = useLoad(async () => {
        changelog.value = null;
        changelog.value = await getChangelog();
    });
    return { changelog, failed, reload: fetch };
}
