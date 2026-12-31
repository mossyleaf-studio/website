import { ref } from 'vue';
import { deleteLogo, fetchFontFamilies, loadTexts, updateFont, updateTextSection, uploadLogo } from '../infrastructure/api/texts.ts';
import type { Texts } from '../domain/contentTypes.ts';

const texts = ref<Texts | null>(null);
const fontFamilies = ref<string[]>([]);

export function useTexts() {
    return {
        texts,
        load: () => loadTexts(texts),
        save: async (section: string, body: unknown) => {
            texts.value = await updateTextSection(section, body);
            return texts.value;
        },
        uploadLogo: async (file: Blob) => {
            texts.value = await uploadLogo(file);
        },
        removeLogo: async () => {
            texts.value = await deleteLogo();
        },
        chooseFont: async (role: string, family: string | null) => {
            texts.value = await updateFont(role, family);
        },
        fontFamilies,
        loadFontFamilies: async () => {
            if (fontFamilies.value.length === 0) fontFamilies.value = (await fetchFontFamilies()).families;
        },
    };
}
