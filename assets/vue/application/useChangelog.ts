import { ref } from 'vue';
import { getChangelog } from '../infrastructure/api/changelog.ts';
import { useLoad } from './useLoad.ts';
import type { Changelog } from '../domain/contentTypes.ts';

export function useChangelog() {
    const changelog = ref<Changelog | null>(null);
    const { failed, fetch } = useLoad(async () => {
        changelog.value = null;
        changelog.value = await getChangelog();
    });
    return { changelog, failed, reload: fetch };
}
