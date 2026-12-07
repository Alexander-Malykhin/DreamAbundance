<script setup>
defineProps({ as: { type: String, default: 'div' } });
</script>

<template>
    <component :is="as" class="container mx-auto min-w-0 px-4 sm:px-6 lg:px-8">
        <slot />
    </component>
</template>
