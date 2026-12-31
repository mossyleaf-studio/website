<script setup lang="ts">
import { BetweenHorizontalEnd, BetweenVerticalEnd, Bold, Columns3, Heading2, Heading3, Italic, Link, List, ListOrdered, Minus, Quote, Redo2, Rows3, Strikethrough, Table, Trash2, Undo2 } from '@lucide/vue';
import { Editor, EditorContent } from '@tiptap/vue-3';
import { PopoverAnchor, PopoverContent, PopoverPortal, PopoverRoot } from 'reka-ui';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { editorExtensions, isSafeLink, markdownManager } from './markdownEditor.ts';
import BaseButton from './BaseButton.vue';
import FieldError from './FieldError.vue';
import IconButton from './IconButton.vue';

type Tool = { key: string; icon: Component; active?: boolean; disabled?: boolean; run: () => unknown };

const props = withDefaults(defineProps<{
    label: string; name: string; lang?: string | null; rows?: number | undefined; invalid?: boolean; required?: boolean; describedBy?: string | null;
}>(), { lang: null, rows: 6, invalid: false, required: false, describedBy: null });

const model = defineModel<string>({ required: true });

const { t } = useI18n();
const manager = markdownManager();
const editor = shallowRef<Editor | null>(null);
const linkOpen = ref(false);
const address = ref('');
const addressInvalid = ref(false);
const addressField = ref<HTMLInputElement | null>(null);
const field = ref<HTMLElement | null>(null);
let known = model.value;

const attributes = () => ({
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-label': props.label,
    'aria-required': String(props.required),
    'aria-invalid': String(props.invalid),
    ...(props.describedBy ? { 'aria-describedby': props.describedBy } : {}),
    ...(props.lang ? { lang: props.lang } : {}),
});

function create() {
    editor.value?.destroy();
    editor.value = new Editor({
        extensions: editorExtensions(),
        content: manager.parse(model.value),
        editorProps: { attributes: attributes(), handleDOMEvents: { keydown: (_view, event) => event.key === 'Escape' } },
        onUpdate: ({ editor: current }) => {
            known = manager.serialize(current.getJSON());
            model.value = known;
        },
    });
}

onMounted(create);
onBeforeUnmount(() => editor.value?.destroy());

watch(model, (value) => {
    if (value === known) return;
    known = value;
    create();
});

watch(() => [props.label, props.lang, props.required, props.invalid, props.describedBy], () => editor.value?.setOptions({ editorProps: { attributes: attributes() } }));

const tools = computed<Tool[]>(() => {
    const e = editor.value;
    if (!e) return [];
    const chain = () => e.chain().focus();
    return [
        { key: 'heading2', icon: Heading2, active: e.isActive('heading', { level: 2 }), run: () => chain().toggleHeading({ level: 2 }).run() },
        { key: 'heading3', icon: Heading3, active: e.isActive('heading', { level: 3 }), run: () => chain().toggleHeading({ level: 3 }).run() },
        { key: 'bold', icon: Bold, active: e.isActive('bold'), run: () => chain().toggleBold().run() },
        { key: 'italic', icon: Italic, active: e.isActive('italic'), run: () => chain().toggleItalic().run() },
        { key: 'strike', icon: Strikethrough, active: e.isActive('strike'), run: () => chain().toggleStrike().run() },
        { key: 'bulletList', icon: List, active: e.isActive('bulletList'), run: () => chain().toggleBulletList().run() },
        { key: 'orderedList', icon: ListOrdered, active: e.isActive('orderedList'), run: () => chain().toggleOrderedList().run() },
        { key: 'quote', icon: Quote, active: e.isActive('blockquote'), run: () => chain().toggleBlockquote().run() },
        { key: 'link', icon: Link, active: e.isActive('link'), run: () => { e.view.focus(); linkOpen.value = true; } },
        { key: 'table', icon: Table, active: e.isActive('table'), run: () => chain().insertTable({ rows: 2, cols: 2, withHeaderRow: true }).run() },
        { key: 'rule', icon: Minus, run: () => chain().setHorizontalRule().run() },
        { key: 'undo', icon: Undo2, disabled: !e.can().undo(), run: () => chain().undo().run() },
        { key: 'redo', icon: Redo2, disabled: !e.can().redo(), run: () => chain().redo().run() },
    ];
});

const tableTools = computed<Tool[]>(() => {
    const e = editor.value;
    if (!e?.isActive('table')) return [];
    const chain = () => e.chain().focus();
    return [
        { key: 'addRow', icon: BetweenHorizontalEnd, run: () => chain().addRowAfter().run() },
        { key: 'addColumn', icon: BetweenVerticalEnd, run: () => chain().addColumnAfter().run() },
        { key: 'deleteRow', icon: Rows3, run: () => chain().deleteRow().run() },
        { key: 'deleteColumn', icon: Columns3, run: () => chain().deleteColumn().run() },
        { key: 'deleteTable', icon: Trash2, run: () => chain().deleteTable().run() },
    ];
});

watch(linkOpen, async (open) => {
    if (!open) return;
    const href: unknown = editor.value?.getAttributes('link')['href'];
    address.value = typeof href === 'string' ? href : '';
    addressInvalid.value = false;
    await nextTick();
    addressField.value?.focus();
});

function focusText() {
    const focused = document.activeElement;
    if (!focused || focused === document.body || field.value?.contains(focused)) editor.value?.commands.focus();
}

function applyLink() {
    const href = address.value.trim();
    if (!isSafeLink(href)) {
        addressInvalid.value = true;
        return;
    }
    const e = editor.value;
    if (!e) return;
    const chain = e.chain().focus();
    if (e.isActive('link')) {
        chain.extendMarkRange('link').setLink({ href }).run();
    } else if (e.state.selection.empty) {
        chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else {
        chain.setLink({ href }).run();
    }
    linkOpen.value = false;
}

function removeLink() {
    editor.value?.chain().focus().extendMarkRange('link').unsetLink().run();
    linkOpen.value = false;
}
</script>

<template>
    <div ref="field" :class="['rich-text', { 'rich-text--invalid': invalid }]" :data-name="name" :style="{ '--rich-text-rows': rows }">
        <PopoverRoot v-model:open="linkOpen">
            <PopoverAnchor as-child>
                <div class="rich-text__toolbar" role="toolbar" :aria-label="t('admin.richText.toolbar')" @mousedown.prevent>
                    <IconButton
                        v-for="tool in tools"
                        :key="tool.key"
                        :icon="tool.icon"
                        :label="t(`admin.richText.${tool.key}`)"
                        :pressed="tool.active"
                        :disabled="tool.disabled"
                        :data-tool="tool.key"
                        @click="tool.run"
                    />
                    <template v-if="tableTools.length">
                        <span class="rich-text__divider" aria-hidden="true" />
                        <IconButton v-for="tool in tableTools" :key="tool.key" :icon="tool.icon" :label="t(`admin.richText.${tool.key}`)" :data-tool="tool.key" @click="tool.run" />
                    </template>
                </div>
            </PopoverAnchor>
            <PopoverPortal>
                <PopoverContent class="popover rich-text__link" side="bottom" align="start" :side-offset="4" :collision-padding="8" @close-auto-focus.prevent="focusText">
                    <div class="rich-text__link-form" data-test="rich-link-form">
                        <input
                            ref="addressField"
                            v-model="address"
                            type="text"
                            inputmode="url"
                            name="linkAddress"
                            placeholder="https://"
                            spellcheck="false"
                            autocapitalize="none"
                            :aria-label="t('admin.richText.linkForm.address')"
                            :aria-invalid="addressInvalid"
                            @input="addressInvalid = false"
                            @keydown.enter.prevent="applyLink"
                        />
                        <FieldError v-if="addressInvalid">{{ t('admin.richText.linkForm.invalid') }}</FieldError>
                        <div class="rich-text__link-actions">
                            <BaseButton v-if="editor?.isActive('link')" variant="ghost" @click="removeLink">{{ t('admin.richText.linkForm.remove') }}</BaseButton>
                            <BaseButton @click="applyLink">{{ t('admin.richText.linkForm.apply') }}</BaseButton>
                        </div>
                    </div>
                </PopoverContent>
            </PopoverPortal>
        </PopoverRoot>
        <div class="rich-text__scroll" @keyup.tab="field?.scrollIntoView({ block: 'nearest' })">
            <EditorContent v-if="editor" :editor="editor" />
            <div v-else />
        </div>
    </div>
</template>

<style scoped>
.rich-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border: 0.0625rem solid var(--color-border-strong);
    border-radius: var(--radius);
    background: var(--color-surface);
    transition: border-color var(--transition), box-shadow var(--transition);
}

.rich-text:focus-within { border-color: var(--color-accent); box-shadow: var(--focus-ring); }
.rich-text--invalid { border-color: var(--color-danger); }

.rich-text__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-1);
    border-bottom: 0.0625rem solid var(--color-border);
}

.rich-text__divider { align-self: stretch; width: 0.0625rem; margin: 0 var(--space-1); background: var(--color-border-strong); }
.rich-text__scroll { max-height: 32rem; overflow-y: auto; }

.rich-text__link-form { display: flex; flex-direction: column; gap: var(--space-2); }
.rich-text__link-form input { width: 100%; min-height: 2.375rem; padding: var(--space-2) var(--space-3); border: 0.0625rem solid var(--color-border-strong); border-radius: var(--radius); background: var(--color-surface); color: var(--color-text); }
.rich-text__link-form input[aria-invalid="true"] { border-color: var(--color-danger); }
.rich-text__link-actions { display: flex; justify-content: flex-end; gap: var(--space-2); }

.rich-text :deep(.tiptap) {
    min-height: calc(var(--rich-text-rows) * 1.5em);
    padding: var(--space-2) var(--space-3);
    outline: none;
    line-height: 1.5;
    overflow-wrap: break-word;
}

.rich-text :deep(.tiptap > * + *), .rich-text :deep(.tiptap :is(td, th) > * + *) { margin-top: var(--space-3); }
.rich-text :deep(.tiptap h1), .rich-text :deep(.tiptap h2) { font-family: var(--font-display); font-size: 1.25rem; font-weight: 400; line-height: 1.25; }
.rich-text :deep(.tiptap h3) { font-family: var(--font-display); font-size: 1.0625rem; font-weight: 400; line-height: 1.25; }
.rich-text :deep(.tiptap :is(h4, h5, h6)) { font-size: var(--font-size); font-weight: 700; }
.rich-text :deep(.tiptap :is(ul, ol)) { padding-left: var(--space-5); }
.rich-text :deep(.tiptap ul) { list-style: disc; }
.rich-text :deep(.tiptap ol) { list-style: decimal; }
.rich-text :deep(.tiptap li > * + *) { margin-top: var(--space-1); }
.rich-text :deep(.tiptap blockquote) { margin-inline: 0; padding-left: var(--space-3); border-left: 0.1875rem solid var(--color-border-strong); color: var(--color-muted); }
.rich-text :deep(.tiptap a) { color: var(--color-accent); text-decoration: underline; cursor: text; }
.rich-text :deep(.tiptap code) { padding: 0 var(--space-1); border-radius: var(--radius-sm); background: var(--color-hover); font-family: monospace; font-size: 0.9em; }
.rich-text :deep(.tiptap pre) { padding: var(--space-2) var(--space-3); overflow-x: auto; border-radius: var(--radius); background: var(--color-hover); }
.rich-text :deep(.tiptap pre code) { padding: 0; background: none; }
.rich-text :deep(.tiptap hr) { border: 0; border-top: 0.0625rem solid var(--color-border-strong); }
.rich-text :deep(.tiptap .tableWrapper) { overflow-x: auto; }
.rich-text :deep(.tiptap table) { width: 100%; border-collapse: collapse; table-layout: fixed; }
.rich-text :deep(.tiptap :is(th, td)) { position: relative; min-width: 6rem; padding: var(--space-1) var(--space-2); border: 0.0625rem solid var(--color-border-strong); vertical-align: top; }
.rich-text :deep(.tiptap th) { background: var(--color-hover); font-weight: 600; text-align: left; }
.rich-text :deep(.tiptap .selectedCell::after) { content: ''; position: absolute; inset: 0; background: var(--color-accent-soft); pointer-events: none; }
.rich-text :deep(.tiptap p) { margin: 0; }
</style>

<style>
.rich-text__link { display: block; width: min(22rem, calc(100vw - 2 * var(--space-4))); padding: var(--space-3); }
</style>
