<script setup lang="ts">
withDefaults(defineProps<{ title?: string | null | undefined; description?: string | null | undefined; level?: 2 | 3 | 4 | 5 | 6 }>(), { title: null, description: null, level: 3 });
defineSlots<{ default?: () => unknown; aside?: () => unknown }>();
</script>

<template>
    <section class="form-section">
        <div :class="['form-section__layout', { 'form-section__layout--split': title }]">
            <header v-if="title || description" class="form-section__header">
                <component :is="`h${level}`" v-if="title" class="subheading">{{ title }}</component>
                <p v-if="description" class="form-section__description">{{ description }}</p>
                <slot name="aside" />
            </header>
            <div class="form-section__fields"><slot /></div>
        </div>
    </section>
</template>

<style scoped>
.form-section { container: form-section / inline-size; }
.form-section__layout { display: flex; flex-direction: column; gap: var(--space-3); }
.form-section + .form-section { padding-top: var(--space-5); border-top: 0.0625rem solid var(--color-border); }
.form-section__header { display: flex; min-width: 0; flex-direction: column; align-items: flex-start; gap: var(--space-1); overflow-wrap: anywhere; }
.form-section__description { color: var(--color-muted); font-size: var(--font-size-sm); line-height: 1.4; }
.form-section__fields { display: flex; min-width: 0; flex-direction: column; gap: var(--space-3); }

@container form-section (min-width: 56rem) {
    .form-section__layout--split { display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: var(--space-5); align-items: start; }
}
</style>
