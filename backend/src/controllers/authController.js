import { authService } from '../services/authService.js';

export const authController = {
    login: async (req, res) => {
        const result = await authService.login(req.validated.body);
        res.set('Cache-Control', 'no-store');
        return res.status(200).json(result);
    },

    me: async (req, res) => {
        res.set('Cache-Control', 'no-store');
        return res.status(200).json(req.user);
    },

    logout: async (req, res) => {
        await authService.logout(req.user.id);
        return res.status(204).send();
    },

    changePassword: async (req, res) => {
        await authService.changePassword(req.user.id, req.validated.body);
        return res.status(204).send();
    },
};
