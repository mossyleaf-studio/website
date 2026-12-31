<script setup lang="ts">
import { ImagePlus, Trash2 } from '@lucide/vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ConfirmButton from '../../../ui/ConfirmButton.vue';
import BaseCard from '../../../ui/BaseCard.vue';
import FormSection from '../../../ui/FormSection.vue';
import { useToast } from '../../../../application/useToast.ts';
import { ignoreUnavailable } from '../../../composables/unavailableClick.ts';
import { usePreview } from '../../../../application/usePublication.ts';
import { useTexts } from '../../../../application/useTexts.ts';
import type { Image } from '../../../../domain/contentTypes.ts';

withDefaults(defineProps<{ logo?: Image | null }>(), { logo: null });

const { t } = useI18n();
const { shop: href } = usePreview();
const toast = useToast();
const { uploadLogo, removeLogo } = useTexts();

const sending = ref(false);

async function send({ target }: Event) {
    if (!(target instanceof HTMLInputElement)) return;
    const file = target.files?.[0];
    target.value = '';
    if (!file) return;

    sending.value = true;
    await toast.attempt(() => uploadLogo(file), t('admin.saved'));
    sending.value = false;
}

function remove() {
    void toast.attempt(() => removeLogo(), t('admin.texts.logo.removed'));
}
</script>

<template>
    <div data-test="section-logo">
        <BaseCard>
            <FormSection :title="t('admin.texts.logo.title')" :description="t('admin.texts.logo.hint')" :level="2">
                <template #aside>
                    <a v-if="href" class="logo-section__preview" :href="href" target="_blank" rel="noopener">{{ t('admin.texts.seeShop') }}</a>
                </template>
                <div class="logo-section__body">
                    <div class="logo-section__frame">
                        <img v-if="logo" class="logo-section__image" :src="logo.url" :width="logo.width" :height="logo.height" :alt="t('admin.texts.logo.current')" />
                        <span v-else class="logo-section__empty">{{ t('admin.texts.logo.none') }}</span>
                    </div>
                    <div class="logo-section__actions">
                        <div class="logo-section__buttons">
                            <label :class="['logo-section__upload', { 'logo-section__upload--busy': sending }]">
                                <ImagePlus size="1rem" aria-hidden="true" />
                                {{ logo ? t('admin.texts.logo.replace') : t('admin.texts.logo.upload') }}
                                <input class="visually-hidden" type="file" name="logo" accept="image/png,image/webp,image/jpeg,image/avif" :aria-disabled="sending || undefined" @click="ignoreUnavailable($event, sending)" @change="send" />
                            </label>
                            <ConfirmButton destructive v-if="logo" :icon="Trash2" :label="t('admin.texts.logo.remove')" :message="t('admin.texts.logo.removeMessage')" @confirm="remove" />
                        </div>
                    </div>
                </div>
            </FormSection>
        </BaseCard>
    </div>
</template>

<style scoped>
.logo-section__preview { color: var(--color-muted); font-size: var(--font-size-md); }

.logo-section__body { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-5); }

.logo-section__frame {
    display: grid;
    place-items: center;
    width: 9rem;
    height: 9rem;
    padding: var(--space-2);
    border: 0.0625rem dashed var(--color-border-strong);
    border-radius: var(--radius);
    background: var(--color-bg);
}

.logo-section__image { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; }
.logo-section__empty { color: var(--color-subtle); font-size: var(--font-size-sm); text-align: center; }

.logo-section__actions { display: flex; flex: 1; flex-direction: column; gap: var(--space-3); min-width: 14rem; }
.logo-section__buttons { display: flex; align-items: center; gap: var(--space-2); }

.logo-section__upload {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.375rem;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius);
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 600;
    font-size: var(--font-size-md);
    cursor: pointer;
}

.logo-section__upload:hover { background: var(--color-accent-strong); }
.logo-section__upload:has(:focus-visible) { outline: 0.125rem solid var(--color-accent); outline-offset: 0.125rem; }
.logo-section__upload--busy { opacity: 0.7; cursor: progress; }
</style>
