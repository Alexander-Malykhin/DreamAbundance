import { BaseController } from '../core/BaseController.js';
import { categoryService } from '../services/categoryService.js';

export const categoryController = new BaseController(categoryService);
