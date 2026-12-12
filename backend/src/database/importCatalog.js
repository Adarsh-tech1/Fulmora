import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import {
  Category,
  Product,
  Seller,
  SellerListing,
  User,
} from '../models/index.js';
import { catalogImportSchema } from './catalogImport.validation.js';

function reportValidationIssues(issues) {
  console.error('Catalog file validation failed:');
  for (const issue of issues) {
    console.error(`- ${issue.path.join('.') || 'catalog'}: ${issue.message}`);
  }
}

async function loadCatalogFile(filePath) {
  let contents;
  try {
    contents = await readFile(filePath, 'utf8');
  } catch {
    throw new Error(`Cannot read catalog file: ${filePath}`);
  }

  let source;
  try {
    source = JSON.parse(contents);
  } catch {
    throw new Error('Catalog file is not valid JSON.');
  }

  const result = catalogImportSchema.safeParse(source);
  if (!result.success) {
    reportValidationIssues(result.error.issues);
    return null;
  }
  return result.data;
}

async function prepareImport(catalog) {
  const categorySlugs = [...new Set([
    ...catalog.categories.map((item) => item.slug),
    ...catalog.products.map((item) => item.categorySlug),
  ])];
  const productSlugs = [...new Set([
    ...catalog.products.map((item) => item.slug),
    ...catalog.sellerListings.map((item) => item.productSlug),
  ])];
  const sellerEmails = [...new Set(catalog.sellerListings.map((item) => item.sellerEmail))];

  const [existingCategories, existingProducts, users] = await Promise.all([
    categorySlugs.length ? Category.find({ slug: { $in: categorySlugs } }).lean() : [],
    productSlugs.length ? Product.find({ slug: { $in: productSlugs } }).lean() : [],
    sellerEmails.length ? User.find({ email: { $in: sellerEmails } }, { _id: 1, email: 1 }).lean() : [],
  ]);
  const categoryBySlug = new Map(existingCategories.map((item) => [item.slug, item]));
  const productBySlug = new Map(existingProducts.map((item) => [item.slug, item]));
  const userByEmail = new Map(users.map((item) => [item.email, item]));
  const sellerByEmail = new Map();

  for (const product of catalog.products) {
    const category = categoryBySlug.get(product.categorySlug);
    const categoryInFile = catalog.categories.some((item) => item.slug === product.categorySlug);
    if (!category && !categoryInFile) {
      throw new Error(`Product "${product.slug}" references missing category "${product.categorySlug}".`);
    }

    const existing = productBySlug.get(product.slug);
    if (existing && (!category || String(existing.category_id) !== String(category._id))) {
      throw new Error(`Existing product "${product.slug}" has a different or invalid category reference; it was not changed.`);
    }
  }

  if (sellerEmails.length) {
    const sellerUserIds = users.map((item) => item._id);
    const sellers = sellerUserIds.length
      ? await Seller.find({ user_id: { $in: sellerUserIds } }).lean()
      : [];
    const userEmailById = new Map(users.map((item) => [String(item._id), item.email]));
    for (const seller of sellers) {
      const email = userEmailById.get(String(seller.user_id));
      if (email) sellerByEmail.set(email, seller);
    }
  }

  const listingProductSlugs = new Set([
    ...productBySlug.keys(),
    ...catalog.products.map((item) => item.slug),
  ]);
  for (const listing of catalog.sellerListings) {
    if (!listingProductSlugs.has(listing.productSlug)) {
      throw new Error(`Seller listing references missing product "${listing.productSlug}".`);
    }
    if (!userByEmail.has(listing.sellerEmail)) {
      throw new Error(`Seller account "${listing.sellerEmail}" does not exist; listings do not create seller accounts.`);
    }
    const seller = sellerByEmail.get(listing.sellerEmail);
    if (!seller || seller.status !== 'APPROVED') {
      throw new Error(`Seller "${listing.sellerEmail}" must have an approved seller profile before importing offers.`);
    }
  }

  const listingSellers = [...new Set(catalog.sellerListings.map((item) => sellerByEmail.get(item.sellerEmail)._id))];
  const listingProducts = [...new Set([
    ...existingProducts.map((item) => item._id),
  ])];
  const existingListingFilters = [];
  if (listingProducts.length) existingListingFilters.push({ product_id: { $in: listingProducts } });
  if (catalog.sellerListings.length) {
    existingListingFilters.push({ sku: { $in: catalog.sellerListings.map((item) => item.sku) } });
  }
  const existingListings = listingSellers.length && existingListingFilters.length
    ? await SellerListing.find({
      seller_id: { $in: listingSellers },
      $or: existingListingFilters,
    }).lean()
    : [];
  const productSlugById = new Map(existingProducts.map((item) => [String(item._id), item.slug]));
  const sellerEmailById = new Map([...sellerByEmail.entries()].map(([email, item]) => [String(item._id), email]));
  const listingBySellerProduct = new Map();
  const listingBySellerSku = new Map();

  for (const listing of existingListings) {
    const email = sellerEmailById.get(String(listing.seller_id));
    const slug = productSlugById.get(String(listing.product_id));
    if (email && slug) listingBySellerProduct.set(`${email}:${slug}`, listing);
    if (email) listingBySellerSku.set(`${email}:${listing.sku.toLowerCase()}`, listing);
  }

  for (const listing of catalog.sellerListings) {
    const pair = `${listing.sellerEmail}:${listing.productSlug}`;
    const sku = `${listing.sellerEmail}:${listing.sku.toLowerCase()}`;
    const existingSku = listingBySellerSku.get(sku);
    const existingPair = listingBySellerProduct.get(pair);
    const product = productBySlug.get(listing.productSlug);
    if (existingSku && (!product || String(existingSku.product_id) !== String(product._id))) {
      throw new Error(`SKU "${listing.sku}" is already assigned to another product for seller "${listing.sellerEmail}".`);
    }
    if (existingPair && existingSku && String(existingPair._id) !== String(existingSku._id)) {
      throw new Error(`SKU "${listing.sku}" conflicts with an existing listing for seller "${listing.sellerEmail}".`);
    }
  }

  return { categoryBySlug, productBySlug, sellerByEmail, listingBySellerProduct };
}

async function createIfMissing(Model, filter, document) {
  const existing = await Model.findOne(filter).lean();
  if (existing) return { document: existing, created: false };
  try {
    return { document: await Model.create(document), created: true };
  } catch (error) {
    if (error.code !== 11000) throw error;
    const raced = await Model.findOne(filter).lean();
    if (!raced) throw error;
    return { document: raced, created: false };
  }
}

async function verifyDatabase() {
  const [categories, products, sellers, listings] = await Promise.all([
    Category.find({}, { _id: 1 }).lean(),
    Product.find({}, { _id: 1, category_id: 1 }).lean(),
    Seller.find({}, { _id: 1 }).lean(),
    SellerListing.find({}, { _id: 1, seller_id: 1, product_id: 1 }).lean(),
  ]);
  const categoryIds = new Set(categories.map((item) => String(item._id)));
  const productIds = new Set(products.map((item) => String(item._id)));
  const sellerIds = new Set(sellers.map((item) => String(item._id)));
  return {
    totals: {
      categories: categories.length,
      products: products.length,
      sellers: sellers.length,
      sellerListings: listings.length,
    },
    invalidReferences: {
      productCategories: products.filter((item) => !categoryIds.has(String(item.category_id))).length,
      listingProducts: listings.filter((item) => !productIds.has(String(item.product_id))).length,
      listingSellers: listings.filter((item) => !sellerIds.has(String(item.seller_id))).length,
    },
  };
}

export async function importCatalog(catalog) {
  const prepared = await prepareImport(catalog);
  const imported = {
    categories: 0,
    products: 0,
    sellerListings: 0,
    skippedExisting: {
      categories: 0,
      products: 0,
      sellerListings: 0,
    },
  };

  for (const category of catalog.categories) {
    const result = await createIfMissing(Category, { slug: category.slug }, {
      name: category.name,
      slug: category.slug,
      description: category.description ?? null,
    });
    prepared.categoryBySlug.set(category.slug, result.document);
    if (result.created) imported.categories += 1;
    else imported.skippedExisting.categories += 1;
  }

  for (const product of catalog.products) {
    const result = await createIfMissing(Product, { slug: product.slug }, {
      name: product.name,
      slug: product.slug,
      description: product.description,
      category_id: prepared.categoryBySlug.get(product.categorySlug)._id,
      brand: product.brand ?? null,
      unit: product.unit,
      image_url: product.imageUrl ?? null,
      active: product.active,
    });
    if (!result.created && String(result.document.category_id) !== String(prepared.categoryBySlug.get(product.categorySlug)._id)) {
      throw new Error(`Existing product "${product.slug}" has a different category reference; it was not changed.`);
    }
    prepared.productBySlug.set(product.slug, result.document);
    if (result.created) imported.products += 1;
    else imported.skippedExisting.products += 1;
  }

  for (const listing of catalog.sellerListings) {
    const seller = prepared.sellerByEmail.get(listing.sellerEmail);
    const product = prepared.productBySlug.get(listing.productSlug);
    if (!seller || !product) {
      throw new Error(`Could not resolve seller/product references for listing "${listing.sku}".`);
    }

    const pair = `${listing.sellerEmail}:${listing.productSlug}`;
    if (prepared.listingBySellerProduct.has(pair)) {
      imported.skippedExisting.sellerListings += 1;
      continue;
    }

    const result = await createIfMissing(SellerListing, {
      seller_id: seller._id,
      product_id: product._id,
    }, {
      seller_id: seller._id,
      product_id: product._id,
      sku: listing.sku,
      price: listing.price,
      stock_quantity: listing.stockQuantity,
      status: listing.status,
    });
    if (result.created) imported.sellerListings += 1;
    else imported.skippedExisting.sellerListings += 1;
    prepared.listingBySellerProduct.set(pair, result.document);
  }

  return { imported, verification: await verifyDatabase() };
}

async function main() {
  if (env.NODE_ENV === 'production') {
    throw new Error('Catalog imports are disabled in production.');
  }
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error('Usage: npm run db:import:catalog -- <catalog.json>');
  }

  const catalog = await loadCatalogFile(path.resolve(process.cwd(), inputPath));
  if (!catalog) {
    process.exitCode = 1;
    return;
  }

  await connectDatabase();
  try {
    const result = await importCatalog(catalog);
    console.log(JSON.stringify(result, null, 2));
    const invalid = Object.values(result.verification.invalidReferences).some((count) => count > 0);
    if (invalid) {
      console.error('Import completed, but pre-existing invalid references remain; no records were deleted or overwritten.');
      process.exitCode = 1;
    }
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error(`Catalog import stopped (${error.name || 'IMPORT_ERROR'}): ${error.message}`);
  console.error('Existing records were not updated or deleted. If some missing records were inserted before an error, fix the input and rerun; imports are idempotent.');
  process.exitCode = 1;
});
