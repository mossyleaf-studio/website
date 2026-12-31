<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseModal from '../../../ui/BaseModal.vue';
import { noteMessage, publishingMessage, stateOf } from '../../../../domain/publication.ts';
import { dateFormat } from '../../../../i18n/locale.ts';
import OpeningList from './OpeningList.vue';
import type { Publication, Readiness } from '../../../../domain/contentTypes.ts';

withDefaults(defineProps<{
    publication: Publication;
    readiness?: Readiness | null | undefined;
    failed?: boolean;
    listed?: boolean;
    toList?: boolean;
}>(), { readiness: null, failed: false, listed: false, toList: false });
const open = defineModel<boolean>('open', { required: true });
const { t } = useI18n();
const modal = useTemplateRef<{ handFocusTo: (focus: () => void) => void }>('modal');
const dateFormatter = dateFormat({ dateStyle: 'medium', timeStyle: 'short' });
const state = (publication: Publication) => stateOf(publication, (iso) => (iso === null ? null : dateFormatter.format(new Date(iso))));

function leaveForLink(event: Event) {
    if (!event.defaultPrevented || !(event.target instanceof Element) || !event.target.closest('a')) return;
    modal.value?.handFocusTo(() => document.getElementById('main')?.focus({ preventScroll: true }));
    open.value = false;
}
</script>

<template>
    <BaseModal ref="modal" v-model:open="open" :title="t('admin.publish.label')">
        <div class="publish-details" data-test="publish-details" @click="leaveForLink">
            <p class="publish-details__state">{{ t(`admin.publish.state.${state(publication).key}`, state(publication).params) }}</p>
            <p>{{ publication.pendingChanges ? t('admin.publish.pending') : t('admin.publish.upToDate') }}</p>
            <p data-test="publish-scope">{{ t('admin.publish.scope') }}</p>
            <p>{{ t(`admin.publish.effect.${publishingMessage(publication)}`) }}</p>
            <p v-if="noteMessage(publication)">{{ t(`admin.publish.effect.${noteMessage(publication)}`) }}</p>
            <OpeningList v-if="listed" :readiness="readiness" :failed="failed" :shop-open="publication.open" :autofocus="toList" />
        </div>
    </BaseModal>
</template>

<style scoped>
.publish-details { display: flex; flex-direction: column; gap: var(--space-3); color: var(--color-muted); }
.publish-details__state { color: var(--color-ink); font-weight: 600; }
</style>
