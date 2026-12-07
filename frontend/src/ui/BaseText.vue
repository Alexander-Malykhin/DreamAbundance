<script setup>
defineProps({
    as: { type: String, default: 'p' },
    size: {
        type: String,
        default: 'body',
        validator: (value) => ['body', 'lead', 'small', 'caption', 'eyebrow'].includes(value),
    },
    tone: {
        type: String,
        default: 'body',
        validator: (value) => ['body', 'primary', 'muted', 'mint', 'pink'].includes(value),
    },
});
</script>

<template>
    <component
        :is="as"
        :class="{
            'text-base leading-relaxed': size === 'body',
            'text-lg leading-relaxed sm:text-xl': size === 'lead',
            'text-sm leading-relaxed': size === 'small',
            'text-xs leading-relaxed': size === 'caption',
            'text-xs leading-relaxed font-semibold tracking-widest uppercase': size === 'eyebrow',
            'text-text-body': tone === 'body' && size !== 'lead',
            'text-text-soft': tone === 'body' && size === 'lead',
            'text-text': tone === 'primary',
            'text-text-muted': tone === 'muted',
            'text-mint': tone === 'mint',
            'text-pink': tone === 'pink',
        }"
    >
        <slot />
    </component>
</template>
