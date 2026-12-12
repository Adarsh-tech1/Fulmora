import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { Category, InventoryMovement, Product, Seller, SellerListing, User } from '../models/index.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Demo seeding is disabled in production.');
  process.exit(1);
}
const password = process.env.FULMORA_SEED_PASSWORD;
if (!password || Buffer.byteLength(password, 'utf8') < 10 || Buffer.byteLength(password, 'utf8') > 72) {
  console.error('Set FULMORA_SEED_PASSWORD to a unique 10–72 byte local development password.');
  process.exit(1);
}

const categories = [
  ['Paint & Wall', 'paint-wall', 'Paint, primers, wallpaper and decorating supplies'],
  ['Lighting', 'lighting', 'Indoor and outdoor lighting fixtures'],
  ['Furniture', 'furniture', 'Furniture for home and workspace'],
  ['Tools & Hardware', 'tools-hardware', 'Tools and hardware for DIY projects'],
  ['Flooring', 'flooring', 'Flooring and installation supplies'],
  ['Electrical', 'electrical', 'Electrical fittings and accessories'],
  ['Plumbing', 'plumbing', 'Plumbing materials and fixtures'],
];
const products = [
  ['Interior wall paint · warm white', 'interior-wall-paint-warm-white', 'Washable interior paint for walls. Coverage varies by surface; follow the product label.', 'litre', 'paint-wall', 349, 'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=900&q=80'],
  ['LED ceiling light · soft white', 'led-ceiling-light-soft-white', 'Energy-saving warm white ceiling light for a calm ambient layer.', 'each', 'lighting', 1299, 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85'],
  ['DIY paint roller kit', 'diy-paint-roller-kit', 'Reusable roller and tray set for small home painting projects.', 'kit', 'tools-hardware', 499, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80'],
];

try {
  await connectDatabase();
  const account = await User.findOne({ email: 'seller@fulmora.local' });
  let user = account;
  if (!user) {
    user = await User.create({
      name: 'FULMORA Sample Seller', email: 'seller@fulmora.local',
      password_hash: await bcrypt.hash(password, 12),
    });
  } else console.log('The local sample account already exists; its password and profile were preserved.');

  let seller = await Seller.findOne({ user_id: user._id });
  if (!seller) {
    seller = await Seller.create({
      user_id: user._id, business_name: 'FULMORA Sample Studio', business_type: 'Home improvement',
      phone: '+91-9000000000', address: 'Local development sample address', status: 'APPROVED',
    });
  } else console.log('The existing sample seller status and details were preserved.');

  const categoryBySlug = new Map();
  for (const [name, slug, description] of categories) {
    const category = await Category.findOneAndUpdate(
      { slug }, { $setOnInsert: { name, description } }, { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    categoryBySlug.set(slug, category);
  }
  for (let index = 0; index < products.length; index += 1) {
    const [name, slug, description, unit, categorySlug, price, image_url] = products[index];
    const product = await Product.findOneAndUpdate(
      { slug },
      { $setOnInsert: { category_id: categoryBySlug.get(categorySlug)._id, name, description, unit, image_url, active: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    let listing = await SellerListing.findOne({ seller_id: seller._id, product_id: product._id });
    if (!listing) {
      listing = await SellerListing.create({
        seller_id: seller._id, product_id: product._id, sku: `FUL-DEMO-${index + 1}`,
        price, stock_quantity: 24,
      });
      await InventoryMovement.create({
        listing_id: listing._id, change_quantity: 24, reason: 'INITIAL',
      });
    }
  }
  console.log('Local MongoDB demo catalog is ready. Sign in with seller@fulmora.local; existing account credentials were not changed.');
} catch (error) {
  console.error(`MongoDB demo seed failed (${error.name || 'DATABASE_ERROR'}). Check MongoDB availability and backend configuration.`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
