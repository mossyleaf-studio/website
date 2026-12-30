import { ref } from 'vue';
import { deleteLogo, fetchFontFamilies, loadTexts, updateFont, updateTextSection, uploadLogo } from '../infrastructure/api/texts.js';

const texts = ref(null);
const fontFamilies = ref([]);

export function useTexts() {
    return {
        texts,
        load: () => loadTexts(texts),
        save: async (section, body) => {
            texts.value = await updateTextSection(section, body);
            return texts.value;
        },
        uploadLogo: async (file) => {
            texts.value = await uploadLogo(file);
        },
        removeLogo: async () => {
            texts.value = await deleteLogo();
        },
        chooseFont: async (role, family) => {
            texts.value = await updateFont(role, family);
        },
        fontFamilies,
        loadFontFamilies: async () => {
            if (fontFamilies.value.length === 0) fontFamilies.value = (await fetchFontFamilies()).families;
        },
    };
}
