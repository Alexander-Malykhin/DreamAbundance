import { USER_LIMITS } from './userForm.js';

export function createEmptyPasswordForm() {
    return {
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    };
}

export function validatePasswordForm(form) {
    const errors = {};

    if (!form.currentPassword) {
        errors.currentPassword = 'Введите текущий пароль';
    }

    if (!form.newPassword) {
        errors.newPassword = 'Введите новый пароль';
    } else if (form.newPassword.length < USER_LIMITS.PASSWORD_MIN_LENGTH) {
        errors.newPassword = `Пароль должен содержать не менее ${USER_LIMITS.PASSWORD_MIN_LENGTH} символов`;
    } else if (
        new TextEncoder().encode(form.newPassword).length > USER_LIMITS.PASSWORD_MAX_LENGTH
    ) {
        errors.newPassword = 'Пароль превышает допустимую длину';
    } else if (form.currentPassword === form.newPassword) {
        errors.newPassword = 'Новый пароль должен отличаться от текущего';
    }

    if (!form.confirmPassword) {
        errors.confirmPassword = 'Подтвердите новый пароль';
    } else if (form.newPassword !== form.confirmPassword) {
        errors.confirmPassword = 'Пароли не совпадают';
    }

    return errors;
}

export function isValidPasswordForm(form) {
    return Object.keys(validatePasswordForm(form)).length === 0;
}
