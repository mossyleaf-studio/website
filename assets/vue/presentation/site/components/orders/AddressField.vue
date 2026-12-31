<script setup lang="ts">
import type { Address } from '../../../../domain/salesTypes.ts';
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue';
import SiteField from '../shared/SiteField.vue';

const props = withDefaults(defineProps<{ id: string; label: string; hint?: string | null; error?: string | null; find: () => Promise<Address[]> }>(), { hint: null, error: null });

const text = defineModel<string>({ required: true });
const emit = defineEmits<{ choose: [suggestion: Address] }>();

const PAUSE = 250;

const input = useTemplateRef<HTMLInputElement>('input');
const suggestions = ref<Address[]>([]);
const active = ref(-1);
const open = computed(() => suggestions.value.length > 0);
const optionId = (index: number) => `${props.id}-option-${index}`;

let timer: ReturnType<typeof setTimeout> | undefined;
let latest = 0;

function close() {
    clearTimeout(timer);
    latest += 1;
    suggestions.value = [];
    active.value = -1;
}

function typed() {
    clearTimeout(timer);
    latest += 1;
    const turn = latest;
    timer = setTimeout(() => void suggest(turn), PAUSE);
}

async function suggest(turn: number) {
    const found = await props.find();
    if (turn !== latest || document.activeElement !== input.value) return;
    suggestions.value = found;
    active.value = -1;
}

function choose(suggestion: Address) {
    close();
    emit('choose', suggestion);
}

function move(event: KeyboardEvent, step: number) {
    if (!open.value) return;
    event.preventDefault();
    const count = suggestions.value.length;
    active.value = active.value < 0 && step < 0 ? count - 1 : (active.value + step + count) % count;
}

function enter(event: KeyboardEvent) {
    if (active.value < 0) return;
    event.preventDefault();
    const suggestion = suggestions.value[active.value];
    if (suggestion) choose(suggestion);
}

onBeforeUnmount(close);
</script>

<template>
    <div class="address">
        <SiteField v-slot="{ control }" :id="id" :label="label" :hint="hint" :error="error">
            <input
                v-bind="control"
                ref="input"
                v-model="text"
                type="text"
                name="line1"
                required
                autocomplete="shipping address-line1"
                inputmode="text"
                enterkeyhint="next"
                role="combobox"
                aria-autocomplete="list"
                :aria-expanded="open ? 'true' : 'false'"
                :aria-controls="`${id}-list`"
                :aria-activedescendant="active < 0 ? undefined : optionId(active)"
                @input="typed"
                @blur="close"
                @keydown.down="move($event, 1)"
                @keydown.up="move($event, -1)"
                @keydown.enter="enter"
                @keydown.esc="close"
            />
        </SiteField>
        <div v-show="open" class="address__panel" @pointerdown.prevent>
            <ul :id="`${id}-list`" class="address__list" role="listbox" :aria-label="$t('checkout.address.suggestions')">
                <li
                    v-for="(suggestion, index) in suggestions"
                    :id="optionId(index)"
                    :key="index"
                    :class="['address__option', { 'address__option--active': index === active }]"
                    role="option"
                    :aria-selected="index === active ? 'true' : 'false'"
                    data-test="address-suggestion"
                    @click="choose(suggestion)"
                >
                    <span class="address__street">{{ suggestion.line1 }}</span>
                    <span>{{ suggestion.postalCode }} {{ suggestion.city }}</span>
                </li>
            </ul>
            <p class="address__source">{{ $t('checkout.address.source') }}</p>
        </div>
        <p class="visually-hidden" role="status">{{ open ? $t('checkout.address.count', { count: suggestions.length }, suggestions.length) : '' }}</p>
    </div>
</template>

<style scoped>
.address {
    position: relative;
}

.address__panel {
    position: absolute;
    top: calc(100% + var(--space-1));
    inset-inline: 0;
    z-index: 1;
    overflow: hidden;
    background: var(--color-card);
    border: var(--border-strong);
    border-radius: var(--radius-field);
    box-shadow: var(--shadow-sheet);
}

.address__list {
    margin: 0;
    padding: 0;
    list-style: none;
}

.address__option {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
    min-height: var(--tap);
    padding: var(--space-2) var(--space-3);
    font-size: var(--font-size-sm);
    line-height: 1.35;
    cursor: pointer;
}

.address__option + .address__option {
    border-top: 0.0625rem solid var(--color-edge);
}

.address__option:hover,
.address__option--active {
    background: var(--color-meadow);
}

.address__street {
    font-weight: 600;
}

.address__source {
    padding: var(--space-2) var(--space-3);
    font-size: var(--font-size-xs);
    color: var(--color-muted);
    border-top: 0.0625rem solid var(--color-edge);
}
</style>
