import { USER_LIMITS } from './userForm.js';

export function createProfileForm(user = null) {
    return {
        name: user?.name ?? '',
        email: user?.email ?? '',
    };
}

export function validateProfile(form) {
    const errors = {};

    const name = form.name?.trim() ?? '';
    const email = form.email?.trim() ?? '';

    if (!name) {
        errors.name = 'Введите имя';
    } else if (name.length > USER_LIMITS.NAME_MAX_LENGTH) {
        errors.name = 'Имя превышает допустимую длину';
    }

    if (!email) {
        errors.email = 'Введите электронную почту';
    } else if (
        email.length > USER_LIMITS.EMAIL_MAX_LENGTH ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        errors.email = 'Введите корректный email';
    }

    return errors;
}

export function isValidProfile(form) {
    return Object.keys(validateProfile(form)).length === 0;
}

export function prepareProfilePayload(form) {
    return {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
    };
}
