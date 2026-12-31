<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { parseCents, printCents } from '../../domain/amount.ts';
import type { Cents } from '../../domain/cents.ts';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{ max?: number | undefined }>(), { max: Number.MAX_SAFE_INTEGER });

const model = defineModel<Cents | null>({ default: null });
const invalid = defineModel<boolean>('invalid', { default: false });

const { locale } = useI18n();
const separator = () => (locale.value === 'fr' ? ',' : '.');
const text = ref(printCents(model.value, separator()));

watch(model, (cents) => {
    if (parseCents(text.value) !== cents) {
        text.value = printCents(cents, separator());
    }
});

function update(event: Event) {
    if (!(event.target instanceof HTMLInputElement)) return;
    text.value = event.target.value;
    const cents = parseCents(text.value, props.max);
    invalid.value = cents === false;
    if (cents !== false) {
        model.value = cents;
    }
}
</script>

<template>
    <input class="money-field" v-bind="$attrs" :value="text" type="text" inputmode="decimal" autocomplete="off" :aria-invalid="invalid ? 'true' : undefined" @input="update" />
</template>

<style scoped>
.money-field { font-variant-numeric: tabular-nums; }
</style>
