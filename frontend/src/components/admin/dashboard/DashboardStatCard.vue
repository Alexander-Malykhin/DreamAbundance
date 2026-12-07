<script setup>
defineProps({
    title: {
        type: String,
        required: true,
    },
    value: {
        type: [Number, String],
        default: '—',
    },
    description: {
        type: String,
        default: '',
    },
    icon: {
        type: String,
        required: true,
    },
    color: {
        type: String,
        default: 'text-white',
    },
});
</script>

<template>
    <article
        class="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 xl:p-6"
    >
        <div class="flex items-center justify-between gap-2">
            <span class="text-xs leading-relaxed text-text-muted sm:text-sm">
                {{ title }}
            </span>

            <img :src="icon" alt="" class="size-5 shrink-0 object-contain" />
        </div>

        <strong class="text-3xl leading-none font-bold xl:text-4xl" :class="color">
            {{ value }}
        </strong>

        <span class="text-xs leading-relaxed text-text-muted">
            {{ description }}
        </span>
    </article>
</template>
