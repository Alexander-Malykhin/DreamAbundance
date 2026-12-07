<script setup>
defineProps({
    as: {
        type: String,
        default: 'h2',
        validator: (value) => ['h1', 'h2', 'h3', 'h4'].includes(value),
    },
    size: {
        type: String,
        default: 'section',
        validator: (value) =>
            ['hero', 'section', 'compact', 'card', 'small', 'drink'].includes(value),
    },
});
</script>

<template>
    <component
        :is="as"
        class="font-bold text-balance text-text"
        :class="{
            'text-5xl leading-tight tracking-tighter sm:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl':
                size === 'hero',
            'text-4xl leading-tight tracking-tight sm:text-5xl lg:text-6xl': size === 'section',
            'text-3xl leading-tight tracking-tight sm:text-4xl xl:text-5xl': size === 'compact',
            'text-2xl leading-snug tracking-tight': size === 'card',
            'text-lg leading-snug tracking-tight': size === 'small',
            'min-h-16 text-2xl leading-tight tracking-tight lg:min-h-20 lg:text-3xl xl:text-4xl':
                size === 'drink',
        }"
    >
        <slot />
    </component>
</template>
