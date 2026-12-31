<script setup lang="ts">
import type { Tree } from '../../../../domain/pageTypes.ts';
import MarkdownNode from './MarkdownNode.vue';

defineProps<{ nodes: Tree[] }>();
</script>

<template>
    <div class="md">
        <MarkdownNode v-for="(node, index) in nodes" :key="index" :node="node" />
    </div>
</template>
