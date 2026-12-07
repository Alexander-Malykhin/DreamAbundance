<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref } from 'vue';
import BaseModal from '@ui/BaseModal.vue';

defineProps({
    image: {
        type: Object,
        required: true,
    },

    error: {
        type: String,
        default: null,
    },

    isDeleting: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['close', 'confirm']);

const modal = ref(null);

const close = () => {
    modal.value?.close();
};

defineExpose({ close });
</script>

<template>
    <BaseModal
        ref="modal"
        title="Удалить фотографию?"
        :disabled="isDeleting"
        @close="emit('close')"
    >
        <div class="flex flex-col gap-5">
            <div
                class="flex h-48 items-center justify-center overflow-hidden rounded-xl border border-border bg-background p-4"
            >
                <img
                    :src="image.path"
                    alt="Удаляемая фотография товара"
                    class="size-full object-contain"
                />
            </div>

            <p class="text-sm leading-relaxed text-text-muted">
                Фотография будет удалена из каталога. Это действие нельзя отменить.
            </p>

            <div
                v-if="image.isMain"
                class="flex items-start gap-3 rounded-xl border border-yellow-300/10 bg-yellow-300/5 p-4"
            >
                <BaseIcon
                    name="warning"
                    class="size-5 shrink-0 text-yellow-300"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />

                <p class="text-xs leading-relaxed text-yellow-300">
                    Это главное фото товара. Если останутся другие фотографии, сервер автоматически
                    назначит новую главную фотографию.
                </p>
            </div>
        </div>

        <p
            v-if="error"
            role="alert"
            class="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
            {{ error }}
        </p>

        <template #footer>
            <div class="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                    type="button"
                    autofocus
                    :disabled="isDeleting"
                    class="flex-1 cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-white transition-colors hover:border-pink disabled:opacity-50"
                    @click="close"
                >
                    Отмена
                </button>

                <button
                    type="button"
                    :disabled="isDeleting"
                    class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    @click="emit('confirm', image)"
                >
                    <span
                        v-if="isDeleting"
                        class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    {{ isDeleting ? 'Удаление...' : 'Удалить фото' }}
                </button>
            </div>
        </template>
    </BaseModal>
</template>
