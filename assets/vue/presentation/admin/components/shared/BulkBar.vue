<script setup lang="ts" generic="Item extends { id: string }">
import { computed, nextTick, useTemplateRef, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../../ui/BaseButton.vue';
import ConfirmButton from '../../../ui/ConfirmButton.vue';
import SelectionBar from '../../../ui/SelectionBar.vue';
import { useBulk } from '../../../composables/useBulk.ts';
import type { useSelection } from '../../../composables/useSelection.ts';
import type { BulkAction } from '../../bulkAction.ts';

const props = defineProps<{
    selection: Omit<ReturnType<typeof useSelection<Item>>, 'items'> & { items: Ref<Item[]> };
    actions: BulkAction<Item>[];
    noun: string;
}>();

const { t } = useI18n();
const bulk = useBulk<Item>(props.selection);
const bar = useTemplateRef<{ root: HTMLElement | null }>('bar');

const AVAILABLE = 'button:not([aria-disabled="true"], :disabled)';

function focusList(leaving: HTMLElement) {
    const page = leaving.parentElement;
    if (!page) return;
    const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const usable = (selector: string) => [...page.querySelectorAll<HTMLElement>(selector)].filter((control) => !leaving.contains(control) && !control.closest('[inert]'));
    const inView = (control: HTMLElement) => {
        const box = control.getBoundingClientRect();
        return box.top >= top && box.bottom <= window.innerHeight;
    };
    const boxes = usable('[role="checkbox"]:not(:disabled)');
    (boxes.find(inView) ?? boxes[0] ?? usable(AVAILABLE)[0])?.focus({ preventScroll: true });
}

async function leave(leaving: Element) {
    if (!(leaving instanceof HTMLElement)) return;
    if (leaving.contains(document.activeElement)) {
        await nextTick();
        focusList(leaving);
    }
    leaving.inert = true;
}

async function run(action: BulkAction<Item>) {
    const root = bar.value?.root;
    await bulk.run(action);
    await nextTick();
    const active = document.activeElement;
    if (props.selection.count.value > 0 && (active === document.body || root?.contains(active))) root?.querySelector<HTMLElement>(AVAILABLE)?.focus();
}

const count = computed(() => props.selection.count.value);
const summary = computed(() => (bulk.progress.value
    ? t('admin.selection.running', bulk.progress.value)
    : t(props.noun, { count: count.value }, count.value)));

const buttons = computed(() => props.actions.map((action) => {
    const targets = bulk.targets(action);
    return { action, targets, label: action.label(targets), disabled: targets === 0 || bulk.progress.value !== null };
}));
</script>

<template>
    <SelectionBar ref="bar" :count="count" :summary="summary" :busy="bulk.progress.value !== null" @clear="selection.clear()" @leave="leave">
        <span v-for="{ action, targets, label, disabled } in buttons" :key="action.key" class="bulk-bar__action" :data-test="`bulk-${action.key}`">
            <ConfirmButton
                v-if="action.confirm"
                :variant="action.tone ?? 'secondary'"
                :destructive="action.tone === 'danger'"
                :label="label"
                :confirm-label="label"
                :message="action.confirm(targets)"
                :disabled="disabled"
                @confirm="run(action)"
            />
            <BaseButton v-else :variant="action.tone ?? 'secondary'" :disabled="disabled" @click="run(action)">{{ label }}</BaseButton>
        </span>
    </SelectionBar>
</template>

<style scoped>
.bulk-bar__action { display: contents; }
</style>
