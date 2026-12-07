import { userService } from '../services/userService.js';

export const userController = {
    getStats: async (req, res) => {
        return res.status(200).json(await userService.getStats());
    },
    getAll: async (req, res) => {
        return res.status(200).json(await userService.getAll(req.validated.query));
    },

    getById: async (req, res) => {
        return res.status(200).json(await userService.getById(req.validated.params.id));
    },

    create: async (req, res) => {
        const user = await userService.create(req.validated.body, req.user.id);
        return res.status(201).json(user);
    },

    update: async (req, res) => {
        const user = await userService.update(
            req.validated.params.id,
            req.validated.body,
            req.user.id,
        );
        return res.status(200).json(user);
    },

    delete: async (req, res) => {
        await userService.delete(req.validated.params.id, req.user.id);
        return res.status(204).send();
    },
};
