import { z } from 'zod';

const slug = z.string().trim().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const realText = (maxLength) => z.string()
  .trim()
  .min(1)
  .max(maxLength)
  .refine((value) => !/^replace[_ -]?with/i.test(value), 'Replace template placeholders with verified catalog data.');

const categorySchema = z.object({
  name: realText(120),
  slug: slug.max(140),
  description: z.string().trim().max(500).refine(
    (value) => !/^replace[_ -]?with/i.test(value),
    'Replace template placeholders with verified catalog data.',
  ).nullable().optional(),
});

const productSchema = z.object({
  name: realText(180),
  slug,
  description: realText(10000),
  categorySlug: slug.max(140),
  brand: z.string().trim().max(120).nullable().optional(),
  unit: z.string().trim().min(1).max(40).default('each'),
  imageUrl: z.string().url().max(1000).nullable().optional(),
  active: z.boolean().default(true),
});

const sellerListingSchema = z.object({
  sellerEmail: z.string().trim().email().transform((email) => email.toLowerCase()),
  productSlug: slug,
  sku: z.string().trim().min(2).max(80).refine(
    (value) => !/^replace[_ -]?with/i.test(value),
    'Replace template placeholders with verified catalog data.',
  ),
  price: z.number().finite().positive().max(10_000_000),
  stockQuantity: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

function findDuplicates(values) {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

export const catalogImportSchema = z.object({
  categories: z.array(categorySchema).max(1000).default([]),
  products: z.array(productSchema).max(10000).default([]),
  sellerListings: z.array(sellerListingSchema).max(50000).default([]),
}).superRefine((catalog, context) => {
  if (!catalog.categories.length && !catalog.products.length && !catalog.sellerListings.length) {
    context.addIssue({ code: 'custom', message: 'Add at least one category, product, or seller listing.' });
  }

  for (const slugValue of findDuplicates(catalog.categories.map((item) => item.slug))) {
    context.addIssue({ code: 'custom', path: ['categories'], message: `Duplicate category slug: ${slugValue}` });
  }

  for (const slugValue of findDuplicates(catalog.products.map((item) => item.slug))) {
    context.addIssue({ code: 'custom', path: ['products'], message: `Duplicate product slug: ${slugValue}` });
  }

  const listingPairs = catalog.sellerListings.map((item) => `${item.sellerEmail}:${item.productSlug}`);
  for (const pair of findDuplicates(listingPairs)) {
    context.addIssue({ code: 'custom', path: ['sellerListings'], message: `Duplicate seller/product listing: ${pair}` });
  }

  const sellerSkus = catalog.sellerListings.map((item) => `${item.sellerEmail}:${item.sku.toLowerCase()}`);
  for (const sku of findDuplicates(sellerSkus)) {
    context.addIssue({ code: 'custom', path: ['sellerListings'], message: `Duplicate seller SKU: ${sku}` });
  }
});
