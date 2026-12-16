<script setup>
defineProps({ name: { type: String, required: true }, filled: Boolean });

const paths = {
    menu: 'M5 8h14l-2 13H7L5 8Zm-1 0h16M8 5h8m-5 3 2-6h4M10 15h.01M14 17h.01M13 13h.01',
    favorites: 'M12 21 3.8 13A5.9 5.9 0 0 1 12 4.6 5.9 5.9 0 0 1 20.2 13Z',
    custom: 'M4 20v-9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9M2 20h20M4 14q2 3 4 0 2-3 4 0 2 3 4 0 2-3 4 0M12 9V6m0-3v.5',
    contacts: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};
</script>

<template>
    <svg
        viewBox="0 0 24 24"
        :fill="filled ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
    >
        <path :d="paths[name]" />
    </svg>
</template>
