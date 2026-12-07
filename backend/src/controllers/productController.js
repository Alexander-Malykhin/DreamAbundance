import { BaseController } from '../core/BaseController.js';
import { productService } from '../services/productService.js';

class ProductController extends BaseController {
    constructor() {
        super(productService);
    }

    getAll = async (req, res) => {
        const products = await this.service.getAll(req.validated.query);
        return res.status(200).json(products);
    };

    getStats = async (req, res) => {
        return res.status(200).json(await this.service.getStats());
    };

    getPublicAll = async (req, res) => {
        const products = await this.service.getPublicAll(req.validated.query);
        return res.status(200).json(products);
    };

    getPublicCategories = async (req, res) => {
        const categories = await this.service.getPublicCategories();
        return res.status(200).json(categories);
    };

    getPublicById = async (req, res) => {
        const product = await this.service.getPublicById(req.validated.params.id);
        return res.status(200).json(product);
    };
}

export const productController = new ProductController();
