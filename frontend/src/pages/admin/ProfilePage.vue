<script setup>
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';

import { useAuthStore } from '@/stores/auth.js';
import { useToastStore } from '@/stores/toast.js';

import { useUnsavedChanges } from '@/composables/useUnsavedChanges.js';

import { createProfileForm, isValidProfile, prepareProfilePayload } from '@/utils/profileForm.js';

import { createEmptyPasswordForm, isValidPasswordForm } from '@/utils/passwordForm.js';

import ProfileHeading from '@components/admin/profile/ProfileHeading.vue';
import ProfileForm from '@components/admin/profile/ProfileForm.vue';
import ProfilePassword from '@components/admin/profile/ProfilePassword.vue';
import ProfileAccount from '@components/admin/profile/ProfileAccount.vue';
import ProfileSecurity from '@components/admin/profile/ProfileSecurity.vue';
import ProfileLogoutModal from '@components/admin/profile/ProfileLogoutModal.vue';

import UnsavedChangesModal from '@ui/UnsavedChangesModal.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';
import AdminFormSkeleton from '@components/admin/AdminFormSkeleton.vue';

const router = useRouter();
const route = useRoute();

const authStore = useAuthStore();
const toastStore = useToastStore();

const {
    user,
    isUpdatingProfile,
    isChangingPassword,
    isLoggingOut,
    isBusy,
    profileError,
    passwordError,
    logoutError,
} = storeToRefs(authStore);

const profile = ref(createProfileForm());
const originalProfile = ref(createProfileForm());

const passwordForm = ref(createEmptyPasswordForm());

const isLogoutModalOpen = ref(false);
const isSessionFinished = ref(false);

const hasProfileChanges = computed(() => {
    return (
        profile.value.name !== originalProfile.value.name ||
        profile.value.email !== originalProfile.value.email
    );
});

const hasPasswordChanges = computed(() => {
    return Object.values(passwordForm.value).some(Boolean);
});

const hasChanges = computed(() => {
    if (isSessionFinished.value) return false;

    return hasProfileChanges.value || hasPasswordChanges.value;
});

const canSaveProfile = computed(() => {
    return !isBusy.value && hasProfileChanges.value && isValidProfile(profile.value);
});

const canSavePassword = computed(() => {
    return !isBusy.value && isValidPasswordForm(passwordForm.value);
});

const {
    isModalOpen: isUnsavedModalOpen,
    confirmLeave,
    cancelLeave,
} = useUnsavedChanges({
    hasChanges,
    isBusy,

    onBlocked: () => {
        toastStore.warning('Дождитесь завершения текущей операции');
    },
});

const setProfile = (data) => {
    originalProfile.value = createProfileForm(data);

    profile.value = {
        ...originalProfile.value,
    };
};

const resetPasswordForm = () => {
    passwordForm.value = createEmptyPasswordForm();
};

const redirectToLogin = async () => {
    isSessionFinished.value = true;

    resetPasswordForm();

    isLogoutModalOpen.value = false;

    await router.replace({
        name: 'admin-login',
    });
};

watch(
    user,
    (value) => {
        if (value) {
            setProfile(value);
        }
    },
    { immediate: true },
);

watch(
    profile,
    () => {
        profileError.value = null;
    },
    { deep: true },
);

watch(
    passwordForm,
    () => {
        passwordError.value = null;
    },
    { deep: true },
);

const handleSaveProfile = async () => {
    if (!canSaveProfile.value) return;

    const updatedUser = await authStore.updateProfile(prepareProfilePayload(profile.value));

    if (!updatedUser) {
        toastStore.error(profileError.value || 'Не удалось сохранить профиль');

        return;
    }

    setProfile(updatedUser);

    toastStore.success('Личные данные успешно сохранены');
};

const handleSavePassword = async () => {
    if (!canSavePassword.value) return;

    if (hasProfileChanges.value) {
        toastStore.warning('Сначала сохраните личные данные');

        return;
    }

    const success = await authStore.changePassword({
        currentPassword: passwordForm.value.currentPassword,
        newPassword: passwordForm.value.newPassword,
    });

    if (!success) {
        toastStore.error(passwordError.value || 'Не удалось изменить пароль');

        return;
    }

    toastStore.success('Пароль изменён. Войдите в аккаунт повторно');

    await redirectToLogin();
};

const handleOpenLogout = () => {
    if (isBusy.value) return;

    logoutError.value = null;

    isLogoutModalOpen.value = true;
};

const handleCloseLogout = async () => {
    if (isLoggingOut.value) return;

    isLogoutModalOpen.value = false;

    if (route.query.action === 'logout') {
        const query = { ...route.query };
        delete query.action;
        await router.replace({ query });
    }
};

const handleLogout = async () => {
    if (isBusy.value) return;

    const success = await authStore.logout();

    if (!success) return;

    await redirectToLogin();
};
watch(
    () => route.query.action,
    (action) => {
        if (action === 'logout') handleOpenLogout();
    },
    { immediate: true },
);
</script>

<template>
    <div class="flex min-w-0 flex-col gap-6">
        <ProfileHeading />

        <template v-if="user">
            <div class="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3">
                <div class="flex min-w-0 flex-col gap-5 xl:col-span-2">
                    <div class="flex min-w-0 flex-col gap-3">
                        <div
                            v-if="hasProfileChanges"
                            class="flex items-center gap-2 text-xs text-yellow"
                        >
                            <span class="size-1.5 shrink-0 rounded-full bg-current" />

                            Есть несохранённые изменения
                        </div>

                        <ProfileForm
                            v-model="profile"
                            :disabled="isBusy"
                            :is-saving="isUpdatingProfile"
                            :can-save="canSaveProfile"
                            :error="profileError"
                            @save="handleSaveProfile"
                        />
                    </div>

                    <ProfilePassword
                        v-model="passwordForm"
                        :disabled="isBusy"
                        :is-saving="isChangingPassword"
                        :error="passwordError"
                        @save="handleSavePassword"
                    />

                    <ProfileSecurity
                        :disabled="isBusy"
                        class="xl:hidden"
                        @logout="handleOpenLogout"
                    />
                </div>

                <ProfileAccount
                    :user="user"
                    :disabled="isBusy"
                    class="hidden xl:flex"
                    @logout="handleOpenLogout"
                />
            </div>
        </template>

        <div
            v-else-if="!isSessionFinished"
            role="status"
            aria-label="Загрузка профиля"
            class="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3"
        >
            <span class="sr-only">Загрузка профиля…</span>
            <div class="flex flex-col gap-5 xl:col-span-2">
                <AdminFormSkeleton />

                <AdminFormSkeleton />
            </div>

            <div
                aria-hidden="true"
                class="hidden flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-6 xl:flex"
            >
                <BaseSkeleton class="size-20 rounded-full" />
                <BaseSkeleton class="h-5 w-3/4" />
                <BaseSkeleton class="h-4 w-1/2" />
                <BaseSkeleton class="h-11 w-full" />
            </div>
        </div>

        <ProfileLogoutModal
            v-if="isLogoutModalOpen"
            :is-loading="isLoggingOut"
            :error="logoutError"
            :has-changes="hasChanges"
            @close="handleCloseLogout"
            @confirm="handleLogout"
        />

        <UnsavedChangesModal
            v-if="isUnsavedModalOpen"
            @confirm="confirmLeave"
            @cancel="cancelLeave"
        />
    </div>
</template>
