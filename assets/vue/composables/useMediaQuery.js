import { onScopeDispose, ref } from 'vue';

export function useMediaQuery(query) {
    const list = window.matchMedia(query);
    const matches = ref(list.matches);
    const follow = (event) => { matches.value = event.matches; };
    list.addEventListener('change', follow);
    onScopeDispose(() => list.removeEventListener('change', follow));
    return matches;
}
