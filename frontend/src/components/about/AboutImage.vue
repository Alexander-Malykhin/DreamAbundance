<script setup>
import cafeNeon from '@assets/about/cafe-neon.webp';
import cafeDessert from '@assets/about/coffee-dessert.webp';
</script>

<template>
    <figure class="order-2 mx-auto w-full max-w-lg md:order-1 md:max-w-none">
        <div class="relative pr-8 pb-12 lg:pr-12">
            <img
                :src="cafeNeon"
                alt="Гости поднимают бабл ти у розовой неоновой вывески «Ни в чём себе не отказывай»"
                width="900"
                height="1200"
                loading="lazy"
                decoding="async"
                class="aspect-3/4 w-full rounded-2xl rounded-tl-4xl object-cover lg:aspect-square"
            />
            <div
                class="absolute right-0 bottom-0 w-36 rotate-6 rounded-2xl bg-surface p-1.5 shadow-2xl sm:w-44 md:w-36 lg:w-44 xl:w-52"
            >
                <img
                    :src="cafeDessert"
                    alt="Кофе с малиной и порционный десерт с цветком"
                    width="196"
                    height="216"
                    loading="lazy"
                    decoding="async"
                    class="aspect-square w-full rounded-xl object-cover sm:aspect-4/5"
                />
            </div>
        </div>
        <figcaption class="mt-6 text-xs leading-relaxed tracking-wide text-text-muted uppercase">
            Мечта изобилия · наша атмосфера
        </figcaption>
    </figure>
</template>
