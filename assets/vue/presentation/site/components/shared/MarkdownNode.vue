<script setup lang="ts">
import type { Tree } from '../../../../domain/pageTypes.ts';
import { computed } from 'vue';
import { elementOf } from '../../../composables/markdown.ts';

const props = defineProps<{ node: Tree }>();

const element = computed(() => elementOf(props.node));
</script>

<template>
    <template v-if="node.type === 'text'">{{ node.text }}</template>
    <br v-else-if="node.type === 'br'" />
    <hr v-else-if="node.type === 'hr'" />
    <code v-else-if="node.type === 'code'">{{ node.text }}</code>
    <pre v-else-if="node.type === 'codeblock'"><code>{{ node.text }}</code></pre>
    <div v-else-if="node.type === 'table'" class="md__table">
        <table>
            <tbody>
                <MarkdownNode v-for="(child, index) in node.children" :key="index" :node="child" />
            </tbody>
        </table>
    </div>
    <component :is="element.tag" v-else v-bind="element.attrs">
        <MarkdownNode v-for="(child, index) in node.children" :key="index" :node="child" />
    </component>
</template>
