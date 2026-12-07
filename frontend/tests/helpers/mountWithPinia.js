import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';

export function mountWithPinia(component, options = {}) {
    const pinia = createPinia();

    return mount(component, {
        ...options,
        global: {
            ...options.global,
            plugins: [pinia, ...(options.global?.plugins ?? [])],
        },
    });
}
