import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const root = new URL('..', import.meta.url);
const component = (code: string, template: string) => `<script setup lang="ts">\n${code}\n</script>\n\n<template>\n    ${template}\n</template>\n`;
const shared = (name: string) => `import ${name} from '../../assets/vue/presentation/ui/${name}.vue';`;

const BUTTON = `${shared('BaseButton')}\nconst run = () => 1;`;
const SELECT = `${shared('BaseSelect')}\nimport { ref } from 'vue';\nconst options = [{ value: 1, label: 'One' }];`;
const TABLE = `${shared('DataTable')}\nconst items = [1];`;
const BADGE = "import OrderStatusBadge from '../../assets/vue/presentation/admin/components/orders/OrderStatusBadge.vue';";
const site = (name: string) => `import ${name} from '../../assets/vue/presentation/site/components/shared/${name}.vue';`;
const auth = (name: string) => `import ${name} from '../../assets/vue/presentation/auth/${name}.vue';`;
const rows = (member: string) => `<DataTable :items="items"><template #default="{ rows }"><tr v-for="row in rows" :key="row"><td>{{ row.${member} }}</td></tr></template></DataTable>`;

test('vue-tsc refuses unknown props and events and wrong types on a component of each folder, and takes ordinary attributes', () => {
    const accepted = {
        Attributes: component(BUTTON, '<BaseButton class="a" data-test="b" aria-label="c" @click="run">Go</BaseButton>'),
        NumberChoice: component(`${SELECT}\nconst chosen = ref(1);`, '<BaseSelect v-model="chosen" :options="options" />'),
        Rows: component(TABLE, rows('toFixed()')),
    };
    const refused = {
        UnknownProp: component(BUTTON, '<BaseButton colour="red" @click="run" />'),
        UnknownEvent: component(BUTTON, '<BaseButton @toggled="run" />'),
        WrongType: component(BUTTON, '<BaseButton :loading="run" />'),
        TextChoice: component(`${SELECT}\nconst chosen = ref('a');`, '<BaseSelect v-model="chosen" :options="options" />'),
        WrongRows: component(TABLE, rows('length')),
        AdminUnknownProp: component(BADGE, '<OrderStatusBadge status="paid" colour="red" />'),
        AdminUnknownEvent: component(BADGE, '<OrderStatusBadge status="paid" @toggled="String" />'),
        AdminWrongType: component(BADGE, '<OrderStatusBadge :status="1" />'),
        SiteUnknownProp: component(site('TapeLabel'), '<TapeLabel colour="red" />'),
        SiteUnknownEvent: component(site('TapeLabel'), '<TapeLabel @toggled="String" />'),
        SiteWrongType: component(site('TapeLabel'), '<TapeLabel :tone="1" />'),
        AuthUnknownProp: component(auth('AuthMessage'), '<AuthMessage colour="red" />'),
        AuthUnknownEvent: component(auth('AuthMessage'), '<AuthMessage @toggled="String" />'),
        AuthWrongType: component(auth('AuthMessage'), '<AuthMessage :variant="1" />'),
    };
    const folder = new URL('var/strict-templates/', root);
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder, { recursive: true });
    writeFileSync(new URL('tsconfig.json', folder), JSON.stringify({ extends: '../../tsconfig.json', include: ['../../assets/*.d.ts', '*.vue'] }));
    Object.entries({ ...accepted, ...refused }).forEach(([name, code]) => { writeFileSync(new URL(`${name}.vue`, folder), code); });

    const { stdout } = spawnSync('node_modules/.bin/vue-tsc', ['--noEmit', '-p', 'var/strict-templates/tsconfig.json'], { cwd: fileURLToPath(root), encoding: 'utf8' });
    const failed = new Set(Array.from(stdout.matchAll(/^var\/strict-templates\/(\w+)\.vue\(\d+,\d+\): error/gm), (match) => match[1] ?? ''));

    expect([...failed].sort()).toEqual(Object.keys(refused).sort());
}, 120_000);
