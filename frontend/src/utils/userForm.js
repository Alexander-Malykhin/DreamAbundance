export const USER_LIMITS = Object.freeze({
    NAME_MAX_LENGTH: 255,
    EMAIL_MAX_LENGTH: 255,
    PASSWORD_MIN_LENGTH: 12,
    PASSWORD_MAX_LENGTH: 72,
});

export function createEmptyUser() {
    return {
        name: '',
        email: '',
        password: '',
        isActive: true,
    };
}

export function validateUser(user, { isEdit = false } = {}) {
    const errors = {};

    const name = user.name?.trim() ?? '';
    const email = user.email?.trim() ?? '';
    const password = user.password ?? '';

    if (!name) {
        errors.name = 'Введите имя администратора';
    } else if (name.length > USER_LIMITS.NAME_MAX_LENGTH) {
        errors.name = 'Имя слишком длинное';
    }

    if (!email) {
        errors.email = 'Введите электронную почту';
    } else if (
        email.length > USER_LIMITS.EMAIL_MAX_LENGTH ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        errors.email = 'Введите корректный email';
    }

    if (!isEdit || password.length > 0) {
        if (password.length < USER_LIMITS.PASSWORD_MIN_LENGTH) {
            errors.password = 'Пароль должен содержать не менее 12 символов';
        } else if (new TextEncoder().encode(password).length > USER_LIMITS.PASSWORD_MAX_LENGTH) {
            errors.password = 'Пароль не должен превышать 72 байта';
        }
    }

    if (typeof user.isActive !== 'boolean') {
        errors.isActive = 'Некорректный статус аккаунта';
    }

    return errors;
}

export function isValidUser(user, options = {}) {
    return Object.keys(validateUser(user, options)).length === 0;
}

export function prepareUserPayload(user, { isEdit = false } = {}) {
    const payload = {
        name: user.name.trim(),
        email: user.email.trim().toLowerCase(),
        isActive: user.isActive,
    };

    if (!isEdit || user.password) {
        payload.password = user.password;
    }

    return payload;
}
