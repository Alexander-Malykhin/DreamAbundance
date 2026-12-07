<script setup>
defineProps({ mobile: Boolean, active: String });
defineEmits(['navigate']);
</script>

<template>
    <nav
        :aria-label="mobile ? 'Мобильная навигация' : 'Основная навигация'"
        :class="mobile ? 'border-t border-border bg-header-glass lg:hidden' : 'hidden lg:block'"
    >
        <div :class="mobile && 'container mx-auto px-4 py-4 sm:px-6'">
            <ul
                class="flex"
                :class="mobile ? 'mb-4 flex-col gap-1' : 'items-center gap-5 xl:gap-8'"
            >
                <li>
                    <a
                        href="#menu"
                        :aria-current="active === 'menu' ? 'location' : undefined"
                        class="block py-3 text-sm text-text-body transition-colors hover:text-pink aria-[current=location]:text-pink"
                        @click="$emit('navigate')"
                        >Меню</a
                    >
                </li>
                <li>
                    <a
                        href="#about"
                        :aria-current="active === 'about' ? 'location' : undefined"
                        class="block py-3 text-sm text-text-body transition-colors hover:text-pink aria-[current=location]:text-pink"
                        @click="$emit('navigate')"
                        >О кафе</a
                    >
                </li>
                <li>
                    <a
                        href="#custom"
                        :aria-current="active === 'custom' ? 'location' : undefined"
                        class="block py-3 text-sm text-text-body transition-colors hover:text-pink aria-[current=location]:text-pink"
                        @click="$emit('navigate')"
                        >Десерты на заказ</a
                    >
                </li>
                <li>
                    <a
                        href="#contacts"
                        :aria-current="active === 'contacts' ? 'location' : undefined"
                        class="block py-3 text-sm text-text-body transition-colors hover:text-pink aria-[current=location]:text-pink"
                        @click="$emit('navigate')"
                        >Как нас найти</a
                    >
                </li>
            </ul>
            <slot />
        </div>
    </nav>
</template>
