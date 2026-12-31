<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted } from 'vue';
import { CircleAlert, CircleCheck, Info, X } from '@lucide/vue';
import { ToastClose, ToastDescription, ToastProvider, ToastRoot, ToastViewport } from 'reka-ui';
import { useI18n } from 'vue-i18n';
import { holdFocus } from '../composables/holdFocus.ts';
import { useToast } from '../../application/useToast.ts';

const { t } = useI18n();

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };
const { toasts, dismiss } = useToast();
const LEAVE_MS = 200;

let giveBack: ReturnType<typeof holdFocus> | null = null;
const leaving = new Set<number>();

function rememberOrigin(event: FocusEvent) {
    const origin = event.relatedTarget;
    if (origin instanceof HTMLElement && !origin.closest('.toast-host')) giveBack = holdFocus(origin);
}

function onOpenChange(id: number, open: boolean) {
    if (open) return;
    const host = document.querySelector('.toast-host');
    const held = host?.contains(document.activeElement);
    leaving.add(id);
    setTimeout(() => { dismiss(id); }, LEAVE_MS);
    if (held) void nextTick(() => giveBack?.(host));
}

function takeEscapeOverDialog(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !document.querySelector('.modal')) return;
    const latest = toasts.findLast((toast) => !leaving.has(toast.id));
    if (!latest) return;
    event.preventDefault();
    event.stopPropagation();
    const host = document.querySelector('.toast-host');
    const held = host?.contains(document.activeElement);
    dismiss(latest.id);
    if (held) void nextTick(() => giveBack?.(host));
}

onMounted(() => { window.addEventListener('keydown', takeEscapeOverDialog, true); });
onBeforeUnmount(() => { window.removeEventListener('keydown', takeEscapeOverDialog, true); });
</script>

<template>
    <ToastProvider :label="t('ui.toast.label')" swipe-direction="right">
        <ToastRoot
            v-for="toast in toasts"
            :key="toast.id"
            :duration="toast.duration"
            :type="toast.type === 'error' ? 'foreground' : 'background'"
            :class="['toast', `toast--${toast.type}`]"
            data-test="toast"
            @update:open="onOpenChange(toast.id, $event)"
        >
            <component :is="ICONS[toast.type]" class="toast__icon" size="1rem" aria-hidden="true" />
            <ToastDescription class="toast__message">{{ toast.message }}</ToastDescription>
            <ToastClose class="toast__close" :aria-label="t('common.close')" @mousedown.prevent><X size="1rem" aria-hidden="true" /></ToastClose>
        </ToastRoot>
        <ToastViewport class="toast-host" @focusin="rememberOrigin" />
    </ToastProvider>
</template>

<style>
.toast-host {
    position: fixed;
    right: var(--space-4);
    bottom: calc(var(--space-4) + env(safe-area-inset-bottom));
    z-index: var(--z-toast);
    width: min(20rem, calc(100vw - 2 * var(--space-4)));
    margin: 0;
    padding: 0;
    list-style: none;
    outline: none;
}

.toast {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 100%;
    translate: 0 calc(-1 * (var(--reka-toast-offset-y) + var(--reka-toast-index) * var(--space-2)));
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius);
    background: var(--color-surface);
    box-shadow: var(--shadow);
    pointer-events: auto;
}

.toast::after { content: ''; position: absolute; top: 100%; right: 0; left: 0; height: var(--space-2); }

.toast__icon { flex: none; margin-top: var(--space-1); color: var(--color-accent); }
.toast--error .toast__icon { color: var(--color-danger); }
.toast--info .toast__icon { color: var(--color-muted); }

.toast__message { flex: 1; min-width: 0; overflow-wrap: anywhere; }

.toast__close {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    border: none;
    background: none;
    cursor: pointer;
    color: var(--color-muted);
    line-height: 1;
}

.toast__close:hover { color: var(--color-ink); }

.toast[data-swipe="move"] { transform: translateX(var(--reka-toast-swipe-move-x)); }

html:has(.selection-bar) .toast-host { translate: 0 calc(-1 * (var(--selection-bar-size, var(--selection-bar-height)) + var(--space-4))); }

@media (prefers-reduced-motion: no-preference) {
    .toast-host { transition: translate var(--duration-240) var(--ease-in-out); }
    .toast { transition: translate var(--duration-240) var(--ease-in-out); }
    .toast[data-state="open"] { animation: toast-in var(--transition); }
    .toast[data-state="closed"] { animation: toast-out var(--transition); }
    .toast[data-swipe="end"] { animation: toast-swipe-out var(--transition); }
    .toast[data-swipe="cancel"] { transition: translate var(--duration-240) var(--ease-in-out), transform var(--duration-240) var(--ease-out); }
}

@keyframes toast-in { from { opacity: 0; transform: translateY(0.5rem); } }
@keyframes toast-out { to { opacity: 0; transform: translateY(0.5rem); } }
@keyframes toast-swipe-out {
    from { transform: translateX(var(--reka-toast-swipe-end-x)); }
    to { opacity: 0; transform: translateX(100%); }
}

@media (max-width: 48rem) {
    .toast-host { bottom: calc(var(--space-7) + var(--space-6) + var(--space-2) + env(safe-area-inset-bottom)); }
    html:has(.selection-bar) .toast-host { translate: 0 calc(-1 * max(0rem, var(--selection-bar-size, var(--selection-bar-height)) + 2 * var(--space-4) - var(--space-7) - var(--space-6) - var(--space-2))); }
}
</style>
