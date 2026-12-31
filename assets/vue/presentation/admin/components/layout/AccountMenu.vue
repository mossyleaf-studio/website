<script setup lang="ts">
import { ChevronsUpDown, History, LogOut } from '@lucide/vue';
import {
    DropdownMenuArrow,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuPortal,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuRoot,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from 'reka-ui';
import { ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useSignedInUser } from '../../../../application/useSignedInUser.ts';
import { LANGUAGES, chooseLanguage, currentLanguage } from '../../../../i18n/locale.ts';

const STUDIO = 'mossyleaf.studio';
const INITIALS = 'MS';

const { t } = useI18n();
const session = useSignedInUser();
const router = useRouter();
let opening = false;
const open = ref(false);
const logoutForm = useTemplateRef<HTMLFormElement>('logoutForm');

function onLanguage(value: unknown) {
    const language = LANGUAGES.find((known) => known.value === value)?.value;
    if (language && language !== currentLanguage()) chooseLanguage(language);
}

function onMenuClosed() {
    if (opening) void router.push({ name: 'changelog' });
    opening = false;
}

const signOut = () => logoutForm.value?.requestSubmit();
</script>

<template>
    <div class="account-menu">
        <form ref="logoutForm" method="post" action="/logout" class="account-menu__form">
            <input type="hidden" name="_csrf_token" :value="session?.logoutToken" />
        </form>
        <DropdownMenuRoot v-model:open="open">
            <DropdownMenuTrigger class="account-menu__trigger" :aria-label="t('admin.nav.account', { name: STUDIO })" @keydown.up.prevent="open = true">
                <span class="account-menu__avatar" aria-hidden="true">{{ INITIALS }}</span>
                <span class="account-menu__identity">
                    <span class="account-menu__studio">{{ STUDIO }}</span>
                    <span class="account-menu__email" :title="session?.email">{{ session?.email }}</span>
                </span>
                <ChevronsUpDown class="account-menu__chevron" size="1rem" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
                <DropdownMenuContent class="popover account-menu__content" side="top" align="start" :side-offset="4" @close-auto-focus="onMenuClosed">
                    <DropdownMenuLabel class="account-menu__label">
                        <span class="account-menu__label-studio">{{ STUDIO }}</span>
                        <span class="account-menu__label-email" :title="session?.email">{{ session?.email }}</span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator class="account-menu__separator" />
                    <DropdownMenuLabel class="account-menu__group">{{ t('admin.nav.language') }}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup :model-value="currentLanguage()" @update:model-value="onLanguage">
                        <DropdownMenuRadioItem
                            v-for="language in LANGUAGES"
                            :key="language.value"
                            :value="language.value"
                            class="popover__item"
                            :lang="language.value"
                            :data-test="language.value === currentLanguage() ? undefined : 'switch-language'"
                        >
                            {{ language.label }}
                        </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator class="account-menu__separator" />
                    <DropdownMenuItem class="popover__item account-menu__action" @select="opening = true">
                        <History size="1rem" :stroke-width="1.75" aria-hidden="true" /> {{ t('admin.nav.changelog') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem class="popover__item account-menu__action" @select="signOut">
                        <LogOut size="1rem" :stroke-width="1.75" aria-hidden="true" /> {{ t('admin.nav.signOut') }}
                    </DropdownMenuItem>
                    <DropdownMenuArrow :width="0" :height="0" />
                </DropdownMenuContent>
            </DropdownMenuPortal>
        </DropdownMenuRoot>
    </div>
</template>

<style scoped>
.account-menu { padding-top: var(--space-4); border-top: 0.0625rem solid var(--color-border); }
.account-menu__form { display: none; }

.account-menu__trigger {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-2);
    border: none;
    border-radius: var(--radius);
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
    transition: background var(--transition);
}

.account-menu__trigger:hover { background: var(--color-bg); }

.account-menu__avatar {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border-radius: var(--radius);
    background: var(--color-accent-soft);
    color: var(--color-accent-strong);
    font-size: var(--font-size-sm);
    font-weight: 600;
}

.account-menu__identity { display: flex; flex: 1; flex-direction: column; min-width: 0; font-size: var(--font-size-sm); }
.account-menu__studio,
.account-menu__email { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.account-menu__studio { font-weight: 600; color: var(--color-ink); }
.account-menu__email { color: var(--color-subtle); }
.account-menu__chevron { flex: none; color: var(--color-subtle); }

@media (max-width: 53.75rem) {
    .account-menu { padding: 0; border-top: none; }
    .account-menu__trigger { width: auto; padding: var(--space-1); }
    .account-menu__identity,
    .account-menu__chevron { display: none; }
}
</style>

<style>
.account-menu__content { min-width: 15rem; max-width: 20rem; padding: var(--space-1); }
.account-menu__label { display: flex; flex-direction: column; padding: var(--space-2) var(--space-3); font-size: var(--font-size-sm); }
.account-menu__label-studio { overflow: hidden; color: var(--color-ink); font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.account-menu__label-email { overflow: hidden; color: var(--color-muted); text-overflow: ellipsis; white-space: nowrap; }
.account-menu__group { padding: var(--space-1) var(--space-3); color: var(--color-subtle); font-size: var(--font-size-xs); font-weight: 600; letter-spacing: var(--tracking-caps); text-transform: uppercase; }
.account-menu__content .account-menu__action { justify-content: flex-start; gap: var(--space-2); }
.account-menu__separator { height: 0.0625rem; margin: var(--space-1) 0; background: var(--color-border); }
.account-menu__content .popover__item[data-state="checked"]::after { content: ''; width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--color-accent); }
</style>
