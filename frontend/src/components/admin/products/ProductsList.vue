<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import ProductCard from './ProductCard.vue';
import ProductStatus from './ProductStatus.vue';

import coffeeIcon from '@assets/admin/coffee.svg';

import { formatPrice, formatDate, getProductImage } from '@/utils/product.js';

defineProps({
    products: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits(['edit-product']);
</script>

<template>
    <div class="min-w-0">
        <div class="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
            <table class="w-full text-left text-sm">
                <thead class="bg-white/5 text-xs text-text-muted">
                    <tr>
                        <th class="px-5 py-4 font-normal">Товар</th>

                        <th class="hidden px-4 py-4 font-normal xl:table-cell">Категория</th>

                        <th class="px-4 py-4 font-normal">Цена</th>

                        <th class="px-4 py-4 font-normal">Видимость</th>

                        <th class="hidden px-4 py-4 font-normal xl:table-cell">Обновлено</th>

                        <th class="px-4 py-4">
                            <span class="sr-only">Действия</span>
                        </th>
                    </tr>
                </thead>

                <tbody class="divide-y divide-border">
                    <tr
                        v-for="product in products"
                        :key="product.id"
                        class="transition-colors hover:bg-white/5"
                    >
                        <td class="px-5 py-4">
                            <div class="flex items-center gap-3">
                                <div
                                    class="flex size-12 shrink-0 items-center justify-center rounded-lg"
                                >
                                    <img
                                        v-if="getProductImage(product)"
                                        :src="getProductImage(product)"
                                        :alt="product.name"
                                        class="size-full object-contain"
                                        loading="lazy"
                                    />

                                    <img
                                        v-else
                                        :src="coffeeIcon"
                                        alt=""
                                        class="size-6 opacity-40"
                                    />
                                </div>

                                <div class="flex min-w-0 flex-col gap-1">
                                    <span class="break-words font-medium text-white">
                                        {{ product.name }}
                                    </span>

                                    <span class="text-xs text-text-muted">
                                        <span class="xl:hidden">
                                            {{ product.category?.name }} ·
                                        </span>

                                        ID {{ String(product.id).padStart(3, '0') }}
                                    </span>
                                </div>
                            </div>
                        </td>

                        <td class="hidden px-4 py-4 text-text-muted xl:table-cell">
                            {{ product.category?.name || '—' }}
                        </td>

                        <td class="whitespace-nowrap px-4 py-4 font-medium text-white">
                            {{ formatPrice(product.price) }}
                        </td>

                        <td class="px-4 py-4">
                            <ProductStatus :is-active="product.isActive" />
                        </td>

                        <td
                            class="hidden whitespace-nowrap px-4 py-4 text-xs text-text-muted xl:table-cell"
                        >
                            {{ formatDate(product.updatedAt) }}
                        </td>

                        <td class="px-4 py-4 text-right">
                            <button
                                type="button"
                                :aria-label="`Редактировать ${product.name}`"
                                title="Редактировать"
                                class="cursor-pointer rounded-lg p-2 text-text-muted transition-colors hover:bg-pink/10 hover:text-pink"
                                @click="emit('edit-product', product.id)"
                            >
                                <BaseIcon
                                    name="edit"
                                    class="size-5"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    aria-hidden="true"
                                />
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>

            <slot name="pagination" />
        </div>

        <div class="flex flex-col gap-3 md:hidden">
            <ProductCard
                v-for="product in products"
                :key="product.id"
                :product="product"
                @edit="emit('edit-product', $event)"
            />

            <slot name="pagination" />
        </div>
    </div>
</template>
