import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter, RouterView } from 'vue-router';
import { useUnsavedChanges } from '@/composables/useUnsavedChanges.js';
import { useAuthStore } from '@/stores/auth.js';
import AdminSidebar from '@/components/admin/AdminSidebar.vue';
import ProfilePage from '@/pages/admin/ProfilePage.vue';
import { installDialogMethods } from './helpers/dialog.js';

let state;
let blocked;
let pinia;
const EmptyPage = { render: () => h('p', 'Готово') };
const Editor = defineComponent({
    setup() {
        const dirty = ref(false);
        const busy = ref(false);
        state = {
            dirty,
            busy,
            ...useUnsavedChanges({ hasChanges: dirty, isBusy: busy, onBlocked: () => blocked() }),
        };
        return () => h('form', 'Редактор');
    },
});

beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    sessionStorage.clear();
    blocked = vi.fn();
    installDialogMethods();
});

async function openEditor({ sidebar = false } = {}) {
    const routes = [
        { path: '/edit/:id', component: Editor },
        { path: '/done', component: EmptyPage },
        { path: '/other', component: EmptyPage },
        { path: '/admin/profile', name: 'admin-profile', component: ProfilePage },
        { path: '/admin/login', name: 'admin-login', component: EmptyPage },
        ...['dashboard', 'products', 'categories', 'users'].map((name) => ({
            path: `/admin/${name}`,
            name: `admin-${name}`,
            component: EmptyPage,
        })),
        { path: '/', component: EmptyPage },
    ];
    const router = createRouter({ history: createMemoryHistory(), routes });
    await router.push('/edit/1');
    await router.isReady();
    const wrapper = mount(() => h('div', [sidebar ? h(AdminSidebar) : null, h(RouterView)]), {
        global: { plugins: [pinia, router] },
    });
    await nextTick();
    return { wrapper, router };
}

describe('Unsaved admin form navigation', () => {
    it('cancels leaving a dirty form and allows leaving after confirmation', async () => {
        const { router } = await openEditor();
        state.dirty.value = true;
        let pending = router.push('/done');
        await flushPromises();
        expect(state.isModalOpen.value).toBe(true);
        state.cancelLeave();
        await pending;
        expect(router.currentRoute.value.path).toBe('/edit/1');
        pending = router.push('/done');
        await flushPromises();
        state.confirmLeave();
        await pending;
        expect(router.currentRoute.value.path).toBe('/done');
    });

    it('blocks navigation while saving even when the form is not dirty', async () => {
        const { router } = await openEditor();
        state.busy.value = true;
        await router.push('/done');
        expect(router.currentRoute.value.path).toBe('/edit/1');
        expect(blocked).toHaveBeenCalledTimes(1);
        expect(state.isModalOpen.value).toBe(false);
    });

    it('protects another product ID but lets same-product query changes through', async () => {
        const { router } = await openEditor();
        state.dirty.value = true;
        await router.push('/edit/1?tab=photos');
        expect(state.isModalOpen.value).toBe(false);
        const pending = router.push('/edit/2');
        await flushPromises();
        expect(state.isModalOpen.value).toBe(true);
        state.cancelLeave();
        await pending;
        expect(router.currentRoute.value.params.id).toBe('1');
    });

    it('protects reload only while dirty or saving and cleans up on unmount', async () => {
        const { wrapper } = await openEditor();
        const event = () => new Event('beforeunload', { cancelable: true });
        let unload = event();
        window.dispatchEvent(unload);
        expect(unload.defaultPrevented).toBe(false);
        state.dirty.value = true;
        unload = event();
        window.dispatchEvent(unload);
        expect(unload.defaultPrevented).toBe(true);
        wrapper.unmount();
        unload = event();
        window.dispatchEvent(unload);
        expect(unload.defaultPrevented).toBe(false);
    });

    it('settles an older navigation before confirming a newer destination', async () => {
        const { router } = await openEditor();
        state.dirty.value = true;
        const first = router.push('/done');
        await flushPromises();
        const second = router.push('/other');
        await flushPromises();
        await first;
        state.confirmLeave();
        await second;
        expect(router.currentRoute.value.path).toBe('/other');
    });

    it('asks about unsaved edits before presenting logout and never logs out on cancel', async () => {
        const store = useAuthStore();
        store.$patch({
            user: { id: 1, name: 'Тест', email: 'admin@example.test' },
            accessToken: 'test-token',
            isInitialized: true,
        });
        const logout = vi.spyOn(store, 'logout').mockResolvedValue(false);
        const { wrapper, router } = await openEditor({ sidebar: true });
        state.dirty.value = true;
        await wrapper.get('button[aria-label="Выйти из аккаунта"]').trigger('click');
        await flushPromises();
        expect(state.isModalOpen.value).toBe(true);
        expect(logout).not.toHaveBeenCalled();
        state.cancelLeave();
        await flushPromises();
        expect(router.currentRoute.value.path).toBe('/edit/1');
        await wrapper.get('button[aria-label="Выйти из аккаунта"]').trigger('click');
        await flushPromises();
        state.confirmLeave();
        await flushPromises();
        expect(router.currentRoute.value.name).toBe('admin-profile');
        const dialog = new DOMWrapper(document.querySelector('dialog'));
        expect(dialog.text()).toContain('Выйти из аккаунта?');
        expect(logout).not.toHaveBeenCalled();
        await dialog
            .findAll('button')
            .find((button) => button.text() === 'Выйти из аккаунта')
            .trigger('click');
        await flushPromises();
        expect(logout).toHaveBeenCalledTimes(1);
        expect(router.currentRoute.value.name).toBe('admin-profile');
        expect(dialog.element.open).toBe(true);
    });
});
