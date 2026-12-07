<script setup>
import { storeToRefs } from 'pinia';
import { useToastStore } from '@/stores/toast.js';
import BaseToast from './BaseToast.vue';

const toastStore = useToastStore();

const { notifications } = storeToRefs(toastStore);
</script>

<template>
    <Teleport to="body">
        <div
            class="pointer-events-none fixed inset-x-4 top-4 z-100 sm:right-6 sm:left-auto sm:w-96"
            role="region"
            aria-label="Уведомления"
        >
            <TransitionGroup
                tag="div"
                class="flex flex-col gap-3"
                enter-active-class="transition duration-300 ease-out motion-reduce:transition-none"
                leave-active-class="transition duration-300 ease-in motion-reduce:transition-none"
                enter-from-class="translate-x-full opacity-0"
                enter-to-class="translate-x-0 opacity-100"
                leave-from-class="translate-x-0 opacity-100"
                leave-to-class="translate-x-full opacity-0"
                move-class="transition-transform duration-300 motion-reduce:transition-none"
            >
                <BaseToast
                    v-for="notification in notifications"
                    :key="notification.id"
                    :notification="notification"
                    @close="toastStore.remove(notification.id)"
                />
            </TransitionGroup>
        </div>
    </Teleport>
</template>
