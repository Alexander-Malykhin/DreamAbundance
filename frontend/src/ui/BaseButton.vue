<script setup>
defineProps({
    href: { type: String, default: undefined },
    type: { type: String, default: 'button' },
    theme: {
        type: String,
        default: 'primary',
        validator: (value) => ['primary', 'secondary', 'text', 'icon'].includes(value),
    },
    size: {
        type: String,
        default: 'regular',
        validator: (value) => ['regular', 'small'].includes(value),
    },
    disabled: Boolean,
});
</script>

<template>
    <component
        :is="href ? 'a' : 'button'"
        :href="disabled ? undefined : href"
        :type="href ? undefined : type"
        :disabled="href ? undefined : disabled"
        :aria-disabled="disabled || undefined"
        :tabindex="href && disabled ? -1 : undefined"
        class="inline-flex items-center justify-center gap-3 text-center leading-snug font-semibold transition duration-300 ease-out disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40 motion-reduce:transform-none motion-reduce:transition-none"
        :class="{
            'min-h-12 rounded-xl px-6 py-3 text-sm sm:min-h-14 sm:px-7 sm:text-base':
                !['icon', 'text'].includes(theme) && size === 'regular',
            'min-h-11 rounded-xl px-5 py-2.5 text-sm':
                !['icon', 'text'].includes(theme) && size === 'small',
            'border border-transparent bg-pink text-on-accent shadow-lg shadow-pink/15 hover:-translate-y-0.5 hover:bg-pink-hover':
                theme === 'primary',
            'border border-border-accent bg-transparent text-pink-soft hover:-translate-y-0.5 hover:border-pink hover:bg-accent-wash':
                theme === 'secondary',
            'min-h-11 w-fit border-b border-border-strong py-1.5 text-sm text-pink-soft hover:border-pink hover:text-pink':
                theme === 'text',
            'size-11 shrink-0 rounded-full border border-border-accent text-2xl text-pink hover:bg-accent-wash':
                theme === 'icon',
        }"
    >
        <slot />
    </component>
</template>
