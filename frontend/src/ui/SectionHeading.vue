<script setup>
import BaseHeading from './BaseHeading.vue';
import BaseText from './BaseText.vue';

defineProps({ eyebrow: String, titleId: String });
</script>

<template>
    <div
        class="mb-8 flex flex-col gap-5 md:mb-12 md:flex-row md:items-end md:justify-between md:gap-10"
    >
        <div class="min-w-0">
            <BaseText v-if="eyebrow" size="eyebrow" tone="mint" class="mb-4 sm:mb-5">
                {{ eyebrow }}
            </BaseText>
            <BaseHeading :id="titleId">
                <slot />
            </BaseHeading>
        </div>
        <BaseText v-if="$slots.description" class="max-w-sm md:pb-1">
            <slot name="description" />
        </BaseText>
    </div>
</template>
