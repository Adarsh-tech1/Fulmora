import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { projectsController } from './projects.controller.js';
import { createProjectSchema, updateItemSchema } from './projects.validation.js';

export const projectsRoutes = Router();
projectsRoutes.use(requireAuth);
projectsRoutes.get('/', projectsController.list);
projectsRoutes.post('/', validate(createProjectSchema), projectsController.create);
projectsRoutes.get('/:id', projectsController.get);
projectsRoutes.get('/:id/shopping-list', projectsController.shoppingList);
projectsRoutes.put('/:projectId/items/:itemId', validate(updateItemSchema), projectsController.updateItem);
