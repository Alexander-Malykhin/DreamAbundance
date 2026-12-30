<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { useMotionPreference } from '@/composables/useMotionPreference.js';

const frame = ref(null);
const content = ref(null);
const reduced = useMotionPreference();
let observer;
let animation;

// Keep natural layout between changes. An interrupted resize starts at the
// current on-screen height, including when a request finishes mid-transition.
onMounted(() => {
    if (!window.ResizeObserver || !frame.value.animate) return;
    let previous = content.value.getBoundingClientRect();
    observer = new ResizeObserver(() => {
        const next = content.value.getBoundingClientRect();
        const from =
            animation?.playState === 'running'
                ? frame.value.getBoundingClientRect().height
                : previous.height;
        const resized = Math.abs(previous.width - next.width) > 1;
        previous = next;
        animation?.cancel();
        if (reduced.value || resized || Math.abs(next.height - from) < 1) return;
        animation = frame.value.animate([{ height: from + 'px' }, { height: next.height + 'px' }], {
            duration: 360,
            easing: 'cubic-bezier(.22, 1, .36, 1)',
        });
    });
    observer.observe(content.value);
});

watch(reduced, () => animation?.cancel());
onBeforeUnmount(() => {
    observer?.disconnect();
    animation?.cancel();
});
</script>

<template>
    <div ref="frame" class="overflow-clip">
        <div ref="content" class="relative flow-root">
            <slot />
        </div>
    </div>
</template>
