import { Router } from 'express';
import { catalogController } from './catalog.controller.js';
export const catalogRoutes = Router();
catalogRoutes.get('/products', catalogController.products);
catalogRoutes.get('/products/:id', catalogController.product);
catalogRoutes.get('/categories', catalogController.categories);
