<script setup>
import icons from '@assets/icons/interface.svg?no-inline';

// Geometry lives in the static SVG asset. Only trusted, local symbol names are used.
defineProps({
    name: {
        type: String,
        required: true,
    },
});
</script>

<template>
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
    >
        <use :href="`${icons}#${name}`" />
    </svg>
</template>
