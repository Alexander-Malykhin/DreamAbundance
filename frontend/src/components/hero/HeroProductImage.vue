<script setup>
import { ref, watch } from 'vue';
import BaseIcon from '@ui/BaseIcon.vue';

const props = defineProps({
    item: { type: Object, default: null },
    decorative: { type: Boolean, default: false },
});
const failed = ref(false);
watch(
    () => props.item?.image,
    () => {
        failed.value = false;
    },
);
</script>

<template>
    <div class="flex min-w-0 items-center justify-center overflow-hidden rounded-2xl">
        <img
            v-if="item?.image && !failed"
            :src="item.image"
            :alt="decorative ? '' : item.name"
            width="800"
            height="800"
            :loading="decorative ? 'lazy' : 'eager'"
            :fetchpriority="decorative ? undefined : 'high'"
            decoding="async"
            draggable="false"
            class="size-full rounded-2xl object-contain"
            @error="failed = true"
        />
        <div v-else class="flex size-full items-center justify-center rounded-2xl bg-surface/50">
            <BaseIcon name="cup" class="size-1/3 text-pink/40" />
            <span v-if="!decorative" class="sr-only">Фотография пока отсутствует</span>
        </div>
    </div>
</template>
