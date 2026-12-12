import { AppError } from '../../utils/errors.js';
import { projectsRepository } from './projects.repository.js';

export function estimateProjectMaterials(data) {
  const wallArea = 2 * (data.lengthM + data.widthM) * data.heightM;
  const roomArea = data.lengthM * data.widthM;
  const rules = [
    { name: 'Interior paint (estimated)', match: 'paint', quantity: Math.max(1, Math.ceil(wallArea * 2 / 10)), unit: 'litres' },
    { name: 'Primer (estimated)', match: 'primer', quantity: Math.max(1, Math.ceil(wallArea / 10)), unit: 'litres' },
    { name: 'Paint roller kit', match: 'roller', quantity: Math.max(1, Math.ceil(wallArea / 35)), unit: 'kits' },
    { name: 'Flooring (estimated)', match: 'floor', quantity: Math.ceil(roomArea * 1.1 * 100) / 100, unit: 'sq m' },
    { name: 'Lighting fixture', match: 'light', quantity: Math.max(1, Math.ceil(roomArea / 12)), unit: 'each' }
  ];
  return rules;
}

export const projectsService = {
  async create(userId, input) {
    const id = await projectsRepository.createWithItems(userId, input, estimateProjectMaterials(input));
    return { id, items: await projectsRepository.items(id), estimateNotice: 'Rule-based planning estimate only. Quantities are approximate; review and edit before purchase.' };
  },
  list(userId) { return projectsRepository.list(userId); },
  async get(userId, id) {
    const project = await projectsRepository.get(userId, id);
    if (!project) throw new AppError('Project not found.', 404, 'NOT_FOUND');
    return { ...project, items: await projectsRepository.items(id), estimateNotice: 'Rule-based estimate; verify quantities for your project.' };
  },
  async updateItem(userId, projectId, itemId, patch) {
    if (!(await projectsRepository.updateItem(userId, projectId, itemId, patch))) throw new AppError('Project item not found.', 404, 'NOT_FOUND');
    return this.get(userId, projectId);
  }
};
