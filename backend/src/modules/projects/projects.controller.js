import { asyncHandler, success } from '../../utils/errors.js';
import { projectsService } from './projects.service.js';

export const projectsController = {
  create: asyncHandler(async (req, res) => success(res, { project: await projectsService.create(req.user.sub, req.validated.body) }, 201)),
  list: asyncHandler(async (req, res) => success(res, { projects: await projectsService.list(req.user.sub) })),
  get: asyncHandler(async (req, res) => success(res, { project: await projectsService.get(req.user.sub, req.params.id) })),
  updateItem: asyncHandler(async (req, res) => success(res, { project: await projectsService.updateItem(req.user.sub, req.params.projectId, req.params.itemId, req.validated.body) })),
  shoppingList: asyncHandler(async (req, res) => {
    const project = await projectsService.get(req.user.sub, req.params.id);
    return success(res, { items: project.items, estimateNotice: project.estimateNotice });
  })
};
