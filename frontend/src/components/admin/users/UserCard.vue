<script setup>
import UserAvatar from './UserAvatar.vue';
import UserStatus from './UserStatus.vue';
import UserActions from './UserActions.vue';

defineProps({
    user: {
        type: Object,
        required: true,
    },

    currentUserId: {
        type: Number,
        default: null,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['edit']);
</script>

<template>
    <article
        class="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-surface p-4 md:items-center md:rounded-none md:border-0 md:bg-transparent md:px-5 md:py-4"
    >
        <UserAvatar :name="user.name" />

        <div class="flex min-w-0 flex-1 flex-col gap-1">
            <h3 class="wrap-break-word text-sm font-medium text-white">
                {{ user.name }}
            </h3>

            <p class="wrap-break-word text-xs text-text-muted">
                {{ user.email }}
            </p>

            <UserStatus
                :is-active="user.isActive"
                :is-current-user="user.id === currentUserId"
                class="mt-1 md:hidden"
            />
        </div>

        <UserStatus
            :is-active="user.isActive"
            :is-current-user="user.id === currentUserId"
            class="hidden md:inline-flex"
        />

        <UserActions :user="user" :disabled="disabled" @edit="emit('edit', $event)" />
    </article>
</template>
