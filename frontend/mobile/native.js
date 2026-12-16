import { onMounted, onBeforeUnmount, ref } from 'vue';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications } from '@capacitor/push-notifications';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

const native = Capacitor.isNativePlatform();
const favoritesKey = 'cafe.favorites.v1';

export function usePhone({ goBack, refresh, goHome }) {
    const online = ref(navigator.onLine);
    const typing = ref(false);
    const favorites = ref([]);
    const message = ref('');
    const pushAvailable = native && import.meta.env.ANDROID_PUSH_CONFIGURED;
    const pushEnabled = ref(false);
    const listeners = [];
    let timer;
    let disposed = false;

    function notify(text) {
        clearTimeout(timer);
        message.value = text;
        timer = setTimeout(() => (message.value = ''), 4000);
    }

    function listen(plugin, event, handler) {
        plugin
            .addListener(event, handler)
            .then((handle) => {
                if (disposed) return handle.remove();
                listeners.push(handle);
            })
            .catch(() => console.warn('Недоступно событие ' + event));
    }

    function tap() {
        if (native) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }

    async function restoreFavorites() {
        try {
            const { value } = await Preferences.get({ key: favoritesKey });
            const ids = JSON.parse(value || '[]');
            if (Array.isArray(ids) && !favorites.value.length)
                favorites.value = ids.filter(Number.isSafeInteger);
        } catch {
            notify('Не удалось загрузить избранное');
        }
    }

    function toggleFavorite(id) {
        tap();
        favorites.value = favorites.value.includes(id)
            ? favorites.value.filter((item) => item !== id)
            : [...favorites.value, id];
        Preferences.set({ key: favoritesKey, value: JSON.stringify(favorites.value) }).catch(() =>
            notify('Не удалось сохранить избранное на устройстве'),
        );
    }

    function openLink(event) {
        const link = event.target.closest('a[href]');
        if (!native || !link || link.protocol !== 'https:' || link.origin === location.origin)
            return;
        event.preventDefault();
        if (!online.value) return notify('Для открытия ссылки нужен интернет');
        Browser.open({ url: link.href, toolbarColor: '#17141e' }).catch(() =>
            notify('Не удалось открыть ссылку'),
        );
    }

    async function togglePush() {
        if (!pushAvailable) return;
        try {
            if (pushEnabled.value) {
                await PushNotifications.unregister();
                pushEnabled.value = false;
                await Preferences.remove({ key: 'cafe.push' });
                return;
            }
            const { receive } = await PushNotifications.requestPermissions();
            if (receive !== 'granted') return notify('Уведомления отключены в настройках Android');
            await PushNotifications.register();
        } catch {
            notify('Не удалось настроить уведомления');
        }
    }

    function setupPush() {
        listen(PushNotifications, 'registration', () => {
            pushEnabled.value = true;
            Preferences.set({ key: 'cafe.push', value: 'on' }).catch(() => {});
        });
        listen(PushNotifications, 'registrationError', () => notify('Уведомления недоступны'));
        listen(PushNotifications, 'pushNotificationReceived', ({ title, body }) => {
            notify([title, body].filter(Boolean).join(' · ') || 'Меню обновлено');
            refresh();
        });
        listen(PushNotifications, 'pushNotificationActionPerformed', () => {
            goHome();
            refresh();
        });
        Promise.all([Preferences.get({ key: 'cafe.push' }), PushNotifications.checkPermissions()])
            .then(([{ value }, { receive }]) => {
                if (value === 'on' && receive === 'granted') return PushNotifications.register();
            })
            .catch(() => notify('Уведомления недоступны'));
    }

    onMounted(() => {
        restoreFavorites();
        listen(Network, 'networkStatusChange', ({ connected }) => {
            online.value = connected;
            if (connected) refresh();
        });
        Network.getStatus()
            .then(({ connected }) => {
                online.value = connected;
                if (connected) refresh();
            })
            .catch(() => refresh());

        if (!native) return;
        listen(App, 'backButton', () => {
            if (!goBack()) App.minimizeApp().catch(() => {});
        });
        listen(App, 'resume', () => {
            if (online.value) refresh();
        });
        listen(Keyboard, 'keyboardWillShow', () => (typing.value = true));
        listen(Keyboard, 'keyboardWillHide', () => (typing.value = false));
        StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
        if (pushAvailable) setupPush();
        requestAnimationFrame(() => SplashScreen.hide().catch(() => {}));
    });

    onBeforeUnmount(() => {
        disposed = true;
        clearTimeout(timer);
        for (const handle of listeners) handle.remove();
    });

    return {
        online,
        typing,
        favorites,
        toggleFavorite,
        tap,
        openLink,
        message,
        pushAvailable,
        pushEnabled,
        togglePush,
    };
}
