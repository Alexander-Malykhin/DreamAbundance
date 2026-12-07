<script setup>
import { onMounted, ref } from 'vue';
import { RouterView } from 'vue-router';
import ToastContainer from '@ui/ToastContainer.vue';

const isMounted = ref(false);
onMounted(() => {
    isMounted.value = true;
});
</script>

<template>
    <RouterView />
    <ToastContainer v-if="isMounted" />
</template>
