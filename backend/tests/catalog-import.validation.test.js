import { describe, expect, it } from 'vitest';
import { catalogImportSchema } from '../src/database/catalogImport.validation.js';

const validCatalog = {
  categories: [{ name: 'Lighting', slug: 'lighting' }],
  products: [{
    name: 'Verified product',
    slug: 'verified-product',
    description: 'Product details from the source catalog.',
    categorySlug: 'lighting',
  }],
  sellerListings: [{
    sellerEmail: 'seller@example.com',
    productSlug: 'verified-product',
    sku: 'REAL-SKU-001',
    price: 125,
    stockQuantity: 0,
  }],
};

describe('catalog import validation', () => {
  it('accepts linked catalog records with an explicitly provided price and stock', () => {
    const result = catalogImportSchema.safeParse(validCatalog);

    expect(result.success).toBe(true);
    expect(result.data.sellerListings[0].stockQuantity).toBe(0);
  });

  it('rejects missing listing price or stock instead of inventing defaults', () => {
    const catalog = structuredClone(validCatalog);
    delete catalog.sellerListings[0].price;
    delete catalog.sellerListings[0].stockQuantity;

    const result = catalogImportSchema.safeParse(catalog);

    expect(result.success).toBe(false);
    expect(result.error.issues.map((issue) => issue.path.join('.'))).toEqual([
      'sellerListings.0.price',
      'sellerListings.0.stockQuantity',
    ]);
  });

  it('rejects duplicate products and malformed category slugs', () => {
    const catalog = structuredClone(validCatalog);
    catalog.products.push({ ...catalog.products[0] });
    catalog.categories[0].slug = 'Lighting';

    expect(catalogImportSchema.safeParse(catalog).success).toBe(false);
  });

  it('rejects the unfilled template placeholders', () => {
    const catalog = structuredClone(validCatalog);
    catalog.products[0].name = 'REPLACE_WITH_REAL_PRODUCT_NAME';

    expect(catalogImportSchema.safeParse(catalog).success).toBe(false);
  });
});
