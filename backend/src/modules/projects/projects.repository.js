import { CustomerProject, Product, ProjectItem, Seller, SellerListing } from '../../models/index.js';
import { inTransaction, requireObjectId } from '../../utils/mongo.js';

const id = (value) => value == null ? null : String(value?._id || value);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const projectView = (project) => project && ({
  id: id(project._id), name: project.name, project_type: project.project_type,
  length_m: project.length_m, width_m: project.width_m, height_m: project.height_m,
  budget: project.budget, status: project.status, created_at: project.created_at,
});

export const projectsRepository = {
  async createWithItems(userId, data, items) {
    return inTransaction(async (session) => {
      const [project] = await CustomerProject.create([{
        user_id: requireObjectId(userId, 'user id'), name: data.name, project_type: data.projectType,
        length_m: data.lengthM, width_m: data.widthM, height_m: data.heightM, budget: data.budget ?? null,
      }], { session });
      const requirements = [];
      for (const item of items) {
        const product = await Product.findOne({ name: new RegExp(escapeRegex(item.match), 'i') }).session(session).lean();
        requirements.push({
          project_id: project._id, product_id: product?._id || null, requirement_name: item.name,
          quantity: item.quantity, unit: item.unit,
        });
      }
      if (requirements.length) await ProjectItem.create(requirements, { session });
      return String(project._id);
    });
  },
  async list(userId) {
    const projects = await CustomerProject.find({ user_id: requireObjectId(userId, 'user id') }).sort({ created_at: -1 }).lean();
    return projects.map(projectView);
  },
  async get(userId, projectId) {
    const project = await CustomerProject.findOne({
      _id: requireObjectId(projectId, 'project id'), user_id: requireObjectId(userId, 'user id'),
    }).lean();
    return projectView(project);
  },
  async items(projectId) {
    const projectObjectId = requireObjectId(projectId, 'project id');
    let rows = await ProjectItem.find({ project_id: projectObjectId }).populate('product_id', 'name').sort({ created_at: 1 }).lean();
    const paint = await Product.findOne({ name: /paint/i }).select('_id name').lean();
    rows = await Promise.all(rows.map(async (row) => {
      let product = row.product_id;
      if (!product && row.requirement_name.toLowerCase().includes('paint') && paint) {
        await ProjectItem.updateOne({ _id: row._id, product_id: null }, { $set: { product_id: paint._id } });
        product = paint;
      }
      const offers = product ? await SellerListing.find({
        product_id: product._id, status: 'ACTIVE',
      }).populate({ path: 'seller_id', match: { status: 'APPROVED' }, select: 'business_name' })
        .sort({ price: 1 }).lean() : [];
      return {
        id: id(row._id), product_id: id(product?._id), selected_listing_id: id(row.selected_listing_id),
        requirement_name: row.requirement_name, quantity: row.quantity, unit: row.unit,
        user_edited: row.user_edited, matched_product: product?.name || null,
        offers: offers.filter((offer) => offer.seller_id).map((offer) => ({
          listing_id: id(offer._id), price: offer.price, stock_quantity: offer.stock_quantity,
          business_name: offer.seller_id.business_name,
        })),
      };
    }));
    return rows;
  },
  async updateItem(userId, projectId, itemId, patch) {
    const project = await CustomerProject.findOne({
      _id: requireObjectId(projectId, 'project id'), user_id: requireObjectId(userId, 'user id'),
    }).select('_id').lean();
    if (!project) return false;
    const item = await ProjectItem.findOne({ _id: requireObjectId(itemId, 'project item id'), project_id: project._id });
    if (!item) return false;
    let selectedListing;
    if (patch.listingId !== undefined) {
      selectedListing = await SellerListing.findOne({
        _id: requireObjectId(patch.listingId, 'listing id'), product_id: item.product_id,
        status: 'ACTIVE', stock_quantity: { $gt: 0 },
      }).populate({ path: 'seller_id', match: { status: 'APPROVED' } });
      if (!selectedListing?.seller_id) return false;
    }
    if (patch.quantity !== undefined) {
      item.quantity = patch.quantity;
      item.user_edited = true;
    }
    if (selectedListing) item.selected_listing_id = selectedListing._id;
    await item.save();
    return true;
  },
};
