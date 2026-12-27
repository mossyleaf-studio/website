<script setup>
import { CircleCheck, Ellipsis, Eye, Send, TriangleAlert } from '@lucide/vue';
import {
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogOverlay,
    AlertDialogPortal,
    AlertDialogRoot,
    AlertDialogTitle,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuPortal,
    DropdownMenuRoot,
    DropdownMenuTrigger,
} from 'reka-ui';
import { computed, ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../components/ui/BaseButton.vue';
import { useToast } from '../../composables/useToast.js';
import { useMediaQuery } from '../../composables/useMediaQuery.js';
import { currentLanguage } from '../../i18n/locale.js';
import { blockingCount, canPublish, canShowNote, lineOf, listShown, noteMessage, publishingMessage, shopHref, shortOf } from '../publication.js';
import OpeningList from './OpeningList.vue';
import PublishDetails from './PublishDetails.vue';
import { usePublication, useReadiness } from '../useContent.js';

const { t } = useI18n();
const toast = useToast();
const { publication, load, publish } = usePublication();
const { readiness, load: loadReadiness, refresh } = useReadiness();
const confirming = ref(null);
const publishing = ref(false);
const readinessFailed = ref(false);
const failed = ref(false);
const details = ref(false);
const toList = ref(false);
const list = useTemplateRef('list');
const menuButton = useTemplateRef('menuButton');
let fromMenu = null;

const wide = useMediaQuery('(min-width: 90rem)');
const compact = useMediaQuery('(max-width: 63.9375rem)');

const refreshReadiness = (read = loadReadiness) => read().then(() => { readinessFailed.value = false; }, () => { readinessFailed.value = true; });

const loadPublication = () => load().then(() => { failed.value = false; }, () => { failed.value = true; });

function loadAll() {
    loadPublication();
    refreshReadiness();
}

loadAll();

const noteEffect = computed(() => noteMessage(publication.value));
const blockerCount = computed(() => blockingCount(readiness.value));
const shownList = computed(() => listShown(publication.value, readiness.value, readinessFailed.value));
const publishable = computed(() => canPublish(publication.value, readiness.value));
const confirmation = computed(() => {
    if (confirming.value === 'note') return publication.value.open ? 'confirmNote' : 'confirmNoteRefresh';
    return publication.value.open ? 'confirmUpdate' : 'confirmFull';
});
const preview = computed(() => shopHref(publication.value, currentLanguage()));
const pending = computed(() => !publication.value.open || publication.value.pendingChanges);
const line = computed(() => t(`admin.publish.line.${lineOf(publication.value, blockerCount.value)}`, { count: blockerCount.value }, blockerCount.value));

function showDetails(atList = false) {
    toList.value = atList;
    details.value = true;
}

function revealList() {
    if (!shownList.value) return;
    if (wide.value) list.value?.reveal();
    else showDetails(true);
}

function afterMenu(event) {
    if (!fromMenu) return;
    event.preventDefault();
    menuButton.value.focus();
    fromMenu();
    fromMenu = null;
}

async function confirm() {
    const page = confirming.value;
    const done = page === 'note' ? 'noteDone' : publication.value.open ? 'updateDone' : 'fullDone';
    confirming.value = null;
    publishing.value = true;
    let published;
    try {
        published = await toast.attempt(() => publish(page), t(`admin.publish.${done}`));
    } finally {
        publishing.value = false;
    }
    await refreshReadiness(refresh);
    if (!published && page === 'full' && blockerCount.value > 0) revealList();
}

function askToPublish() {
    if (publishable.value) confirming.value = 'full';
    else revealList();
}
</script>

<template>
    <div :class="['publish', { 'publish--pending': publication && pending }]" data-test="publish-bar">
        <section v-if="publication" class="publish__row" :aria-label="t('admin.publish.label')">
            <component :is="pending ? TriangleAlert : CircleCheck" class="publish__icon" size="1rem" aria-hidden="true" />
            <p class="publish__state" data-test="publish-state" :data-open="publication.open">
                <span :class="{ 'visually-hidden': compact }" :data-test="!publication.open && blockerCount > 0 ? 'publish-blocking' : undefined">{{ line }}</span>
                <span v-if="compact" aria-hidden="true">{{ t(`admin.publish.short.${shortOf(publication)}`) }}</span>
            </p>
            <p id="publish-bar-effect" class="visually-hidden" data-test="publish-effect">{{ t(`admin.publish.effect.${publishingMessage(publication)}`) }}</p>
            <p v-if="noteEffect" id="publish-bar-note" class="visually-hidden" data-test="note-effect">{{ t(`admin.publish.effect.${noteEffect}`) }}</p>
            <p v-if="blockerCount > 0" id="publish-bar-blocked" class="visually-hidden">{{ t('admin.publish.blocked', { count: blockerCount }, blockerCount) }}</p>
            <div class="publish__actions">
                <template v-if="!compact">
                    <BaseButton variant="ghost" data-test="publish-details-open" @click="showDetails()">{{ t('admin.publish.details') }}</BaseButton>
                    <a v-if="preview" class="publish__preview" :href="preview" target="_blank" rel="noopener" data-test="publish-preview"><Eye size="0.95rem" aria-hidden="true" />{{ t('admin.publish.preview') }}</a>
                    <BaseButton v-if="canShowNote(publication)" variant="ghost" aria-describedby="publish-bar-note" data-test="show-note" @click="confirming = 'note'">{{ t('admin.publish.showNote') }}</BaseButton>
                </template>
                <BaseButton variant="secondary" :loading="publishing" :aria-disabled="!publishable || publishing || undefined" :aria-describedby="blockerCount > 0 ? 'publish-bar-blocked' : 'publish-bar-effect'" data-test="publish-action" @click="askToPublish">
                    <Send class="publish__send" size="0.95rem" aria-hidden="true" />{{ t('admin.publish.publish') }}
                </BaseButton>
                <DropdownMenuRoot v-if="compact">
                    <DropdownMenuTrigger as-child>
                        <button ref="menuButton" type="button" class="publish__more" :aria-label="t('admin.publish.menu')" data-test="publish-menu"><Ellipsis size="1.25rem" aria-hidden="true" /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuPortal>
                        <DropdownMenuContent class="popover publish-menu" align="end" :side-offset="4" @close-auto-focus="afterMenu">
                            <DropdownMenuItem class="popover__item" data-test="publish-details-open" @select="fromMenu = () => showDetails()">{{ t('admin.publish.details') }}</DropdownMenuItem>
                            <DropdownMenuItem v-if="preview" as-child class="popover__item">
                                <a :href="preview" target="_blank" rel="noopener" data-test="publish-preview">{{ t('admin.publish.preview') }}</a>
                            </DropdownMenuItem>
                            <DropdownMenuItem v-if="canShowNote(publication)" class="popover__item" data-test="show-note" @select="fromMenu = () => { confirming = 'note'; }">{{ t('admin.publish.showNote') }}</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenuPortal>
                </DropdownMenuRoot>
            </div>
        </section>
        <div v-else-if="failed" class="publish__row" role="alert">
            <p class="publish__state">{{ t('admin.publish.loadFailed') }}</p>
            <div class="publish__actions"><BaseButton variant="secondary" data-test="publish-retry" @click="loadAll">{{ t('admin.publish.retry') }}</BaseButton></div>
        </div>

        <Teleport v-if="shownList && wide" to="#opening-column" defer>
            <OpeningList ref="list" class="publish__list" :readiness="readiness" :failed="readinessFailed" :shop-open="publication.open" />
        </Teleport>

        <PublishDetails v-if="publication" v-model:open="details" :publication="publication" :readiness="readiness" :failed="readinessFailed" :listed="shownList && !wide" :to-list="toList" />

        <AlertDialogRoot v-if="publication" :open="confirming !== null" @update:open="(open) => !open && (confirming = null)">
            <AlertDialogPortal>
                <AlertDialogOverlay class="modal">
                    <AlertDialogContent class="modal__panel">
                        <AlertDialogTitle class="modal__title">
                            {{ t(`admin.publish.${confirmation}Title`) }}
                        </AlertDialogTitle>
                        <AlertDialogDescription class="publish__message">
                            {{ t(`admin.publish.${confirmation}`) }}
                        </AlertDialogDescription>
                        <div class="actions-row">
                            <AlertDialogCancel as-child><BaseButton variant="ghost">{{ t('common.cancel') }}</BaseButton></AlertDialogCancel>
                            <BaseButton data-test="publish-confirm" @click="confirm">{{ confirming === 'note' ? t('admin.publish.showNote') : t('admin.publish.publish') }}</BaseButton>
                        </div>
                    </AlertDialogContent>
                </AlertDialogOverlay>
            </AlertDialogPortal>
        </AlertDialogRoot>
    </div>
</template>

<style scoped>
.publish {
    position: sticky;
    top: 0;
    z-index: var(--z-strip);
    height: var(--publish-bar-height);
    border-bottom: 0.0625rem solid var(--color-border);
    background: var(--color-surface);
}

.publish--pending { border-color: var(--color-warning); background: var(--color-warning-soft); }
.publish--pending .publish__icon,
.publish--pending .publish__state { color: var(--color-warning); }

.publish__row { display: flex; align-items: center; gap: var(--space-3); height: 100%; padding: 0 var(--space-4); }
.publish__icon { flex: none; }
.publish__state { min-width: 0; color: var(--color-ink); font-weight: 600; font-size: var(--font-size-md); white-space: nowrap; }
.publish__actions { display: flex; flex: none; align-items: center; gap: var(--space-2); margin-left: auto; }
.publish__preview { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-muted); font-size: var(--font-size-md); white-space: nowrap; }
.publish__more { display: inline-flex; padding: var(--space-2); border: none; border-radius: var(--radius); background: none; color: var(--color-ink); cursor: pointer; }
.publish__message { margin: 0; color: var(--color-muted); }

@media (max-width: 75rem) {
    .publish__row { gap: var(--space-2); padding: 0 var(--space-3); }
    .publish__state,
    .publish__preview,
    .publish__actions :deep(.button) { font-size: var(--font-size-sm); }
    .publish__preview svg,
    .publish__send { display: none; }
}

@media (min-width: 90rem) {
    .publish__list { margin-left: var(--space-5); }
}
</style>

<style>
.publish-menu { min-width: 12rem; padding: var(--space-1); }
.publish-menu .popover__item { text-decoration: none; }
</style>
