import api from '@/api/client.js';

export async function getUsers(params = {}) {
    const { data } = await api.get('/users', { params });

    return data;
}

export async function getUserById(id) {
    const { data } = await api.get(`/users/${id}`);

    return data;
}

export async function createUser(payload) {
    const { data } = await api.post('/users', payload);

    return data;
}

export async function updateUser(id, payload) {
    const { data } = await api.patch(`/users/${id}`, payload);

    return data;
}

export async function deleteUser(id) {
    await api.delete(`/users/${id}`);
}

export async function getUsersStats() {
    const { data } = await api.get('/users/stats');

    return data;
}
