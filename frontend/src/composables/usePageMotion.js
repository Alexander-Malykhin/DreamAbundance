import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useMotionPreference } from './useMotionPreference';

export function usePageMotion(root) {
    const progress = ref(0);
    const activeSection = ref('home');
    const scrolled = ref(false);
    const reducedMotion = useMotionPreference();
    let observer;
    let frame = 0;
    let sections = [];
    let reveals = [];

    function reveal(element) {
        element.classList.remove('opacity-0', 'translate-y-8');
        observer?.unobserve(element);
    }

    function update() {
        frame = 0;
        const height = document.documentElement.scrollHeight - window.innerHeight;
        progress.value = height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0;
        scrolled.value = window.scrollY > 24;
        const header = root.value?.querySelector('header');
        const offset = (header?.getBoundingClientRect().height || 0) + 32;
        let active = 'home';
        for (const section of sections) {
            if (section.getBoundingClientRect().top <= offset) active = section.id;
        }
        activeSection.value = active;
    }

    function schedule() {
        if (!frame) frame = requestAnimationFrame(update);
    }

    watch(reducedMotion, (reduced) => {
        if (reduced) reveals.forEach(reveal);
    });

    onMounted(() => {
        if (!root.value) return;
        sections = [...root.value.querySelectorAll('main > section[id]')];
        reveals = [...root.value.querySelectorAll('[data-reveal]')];
        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(
                (entries) => {
                    for (const entry of entries) {
                        if (entry.isIntersecting) reveal(entry.target);
                    }
                },
                { threshold: 0.08 },
            );
            const viewportHeight = window.innerHeight;
            const outsideViewport = reveals.map(
                (item) =>
                    !reducedMotion.value && item.getBoundingClientRect().top >= viewportHeight,
            );
            for (const [index, item] of reveals.entries()) {
                item.classList.add(
                    'transition',
                    'duration-700',
                    'ease-out',
                    'motion-reduce:transition-none',
                );
                if (!outsideViewport[index]) continue;
                item.classList.add('opacity-0', 'translate-y-8');
                observer.observe(item);
            }
        }
        schedule();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
    });

    onBeforeUnmount(() => {
        observer?.disconnect();
        cancelAnimationFrame(frame);
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
    });

    return { progress, activeSection, scrolled };
}
