<script setup>
import { ref, watch } from 'vue';
import BaseIcon from '@ui/BaseIcon.vue';

const props = defineProps({ item: { type: Object, required: true } });
const failed = ref(false);
watch(
    () => props.item.image,
    () => (failed.value = false),
);
</script>

<template>
    <img
        v-if="item.image && !failed"
        :src="item.image"
        alt=""
        class="aspect-square rounded-2xl object-cover"
        @error="failed = true"
    />
    <svg v-else-if="/бабл/i.test(item.categoryLabel)" viewBox="0 0 112 112" aria-hidden="true">
        <rect width="112" height="112" rx="20" fill="#402033" />
        <circle cx="56" cy="56" r="44" fill="#59243f" />
        <ellipse cx="57" cy="94" rx="26" ry="4" fill="#281423" />
        <g transform="rotate(9 56 56)">
            <path d="M56 35 64 12" stroke="#83e5de" stroke-width="8" />
            <path d="M32 36H80L74 88Q73 93 68 93H44Q39 93 38 88Z" fill="#ffe1eb" />
            <path d="M35 48Q45 54 56 48T77 48L72 87Q72 91 67 91H45Q40 91 40 87Z" fill="#ff85b4" />
            <path d="M41 54 44 73" stroke="#ffc8de" stroke-width="4" stroke-linecap="round" />
            <g fill="#4a2237">
                <circle cx="48" cy="83" r="4" />
                <circle cx="58" cy="84" r="4" />
                <circle cx="67" cy="81" r="4" />
                <circle cx="53" cy="75" r="4" />
                <circle cx="65" cy="66" r="4" />
                <circle cx="49" cy="60" r="3" />
            </g>
            <rect x="28" y="30" width="56" height="9" rx="4" fill="#ffd7eb" />
            <rect x="31" y="32" width="48" height="3" rx="1.5" fill="#fff" />
        </g>
        <path
            d="m22 27 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm67 33 2 7 6 2-6 2-2 7-2-7-6-2 6-2Z"
            fill="#ffe1ad"
        />
    </svg>
    <div
        v-else
        class="grid aspect-square place-items-center rounded-2xl bg-surface-raised text-pink"
    >
        <BaseIcon name="cup-saucer" class="size-1/2" />
    </div>
</template>
