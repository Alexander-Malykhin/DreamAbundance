<script setup>
import { ref, onMounted } from 'vue';
import BaseIcon from '@ui/BaseIcon.vue';
import MenuProductGallery from '@components/menu/MenuProductGallery.vue';
import ProductArt from './ProductArt.vue';

defineProps({ item: { type: Object, required: true }, favorite: Boolean });
defineEmits(['close', 'favorite']);
const dialog = ref(null);
onMounted(() => dialog.value.showModal());
</script>

<template>
    <dialog
        ref="dialog"
        aria-labelledby="product-name"
        class="sheet"
        @cancel.prevent="$emit('close')"
        @click.self="$emit('close')"
    >
        <div class="grid gap-5 p-5">
            <div class="flex items-center justify-between">
                <span class="text-sm text-mint">{{ item.categoryLabel }}</span>
                <button
                    aria-label="Закрыть"
                    class="grid size-11 place-items-center rounded-full bg-surface-raised"
                    autofocus
                    @click="$emit('close')"
                >
                    <BaseIcon name="close" class="size-5" />
                </button>
            </div>
            <MenuProductGallery v-if="item.images.length" :name="item.name" :images="item.images" />
            <ProductArt v-else :item="item" class="mx-auto w-36" />
            <div class="flex items-baseline justify-between gap-4 text-xl font-bold">
                <h2 id="product-name" class="wrap-anywhere">{{ item.name }}</h2>
                <span class="text-pink">{{ item.price }}</span>
            </div>
            <p v-if="item.description" class="text-sm leading-relaxed text-text-soft">
                {{ item.description }}
            </p>
            <div v-if="item.ingredients.length">
                <h3 class="mb-1 font-semibold">Состав</h3>
                <p class="text-sm text-text-body">{{ item.ingredients.join(', ') }}</p>
            </div>
            <p class="text-xs text-text-body">Цену и наличие уточняйте в кафе.</p>
            <button class="action" @click="$emit('favorite')">
                {{ favorite ? 'Убрать из избранного' : 'В избранное' }}
            </button>
        </div>
    </dialog>
</template>
