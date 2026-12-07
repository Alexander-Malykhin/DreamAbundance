import api from './client.js';

export const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials, {
        headers: {
            'Content-Type': 'application/json',
        },
    });

    return data;
};

export const getCurrentUser = async () => {
    const { data } = await api.get('/auth/me');

    return data;
};

export const logout = async () => {
    await api.post('/auth/logout');
};

export const changePassword = async (credentials) => {
    await api.patch('/auth/password', credentials);
};
