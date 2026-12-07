import { productImageService } from '../services/productImageService.js';

export const productImageController = {
    getAll: async (req, res) => {
        const images = await productImageService.getAll(req.validated.params.productId);
        return res.status(200).json(images);
    },

    upload: async (req, res) => {
        const images = await productImageService.upload(req.validated.params.productId, req.files);
        return res.status(201).json(images);
    },

    update: async (req, res) => {
        const { productId, id } = req.validated.params;
        const image = await productImageService.update(productId, id, req.validated.body);
        return res.status(200).json(image);
    },

    reorder: async (req, res) => {
        const images = await productImageService.reorder(
            req.validated.params.productId,
            req.validated.body.imageIds,
        );
        return res.status(200).json(images);
    },

    delete: async (req, res) => {
        const { productId, id } = req.validated.params;
        await productImageService.delete(productId, id);
        return res.status(204).send();
    },
};
