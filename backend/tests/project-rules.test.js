import { describe, expect, it } from 'vitest';
import { estimateProjectMaterials } from '../src/modules/projects/projects.service.js';
import { deriveParentStatus } from '../src/modules/orders/orders.repository.js';
import { registerSchema } from '../src/modules/auth/auth.validation.js';

describe('rule-based material estimates', () => {
  it('estimates materials from room area and leaves quantities editable downstream', () => {
    const items = estimateProjectMaterials({ lengthM: 4, widthM: 3, heightM: 2.7 });
    expect(items.find((item) => item.name.startsWith('Interior paint')).quantity).toBe(8);
    expect(items.find((item) => item.name.startsWith('Flooring')).quantity).toBe(13.2);
    expect(items.every((item) => item.quantity > 0 && item.unit)).toBe(true);
  });

  it('rounds each estimate upward so small spaces still get at least one of a material', () => {
    const items = estimateProjectMaterials({ lengthM: 0.1, widthM: 0.1, heightM: 1 });
    expect(items.every((item) => item.quantity > 0)).toBe(true);
    expect(items.find((item) => item.name === 'Lighting fixture').quantity).toBe(1);
  });
});

describe('multi-seller parent order status', () => {
  it('keeps partially shipped seller orders visible as shipped', () => {
    expect(deriveParentStatus(['DELIVERED', 'SHIPPED'])).toBe('SHIPPED');
  });
  it('marks a mix of delivered and cancelled suborders delivered, but all-cancelled cancelled', () => {
    expect(deriveParentStatus(['DELIVERED', 'CANCELLED'])).toBe('DELIVERED');
    expect(deriveParentStatus(['CANCELLED', 'CANCELLED'])).toBe('CANCELLED');
  });
});

describe('registration input safety', () => {
  it('accepts a bcrypt-compatible UTF-8 password and rejects oversized multibyte passwords', () => {
    const base = { name: 'FULMORA Customer', email: 'customer@example.test' };
    expect(registerSchema.safeParse({ body: { ...base, password: 'a'.repeat(72) } }).success).toBe(true);
    expect(registerSchema.safeParse({ body: { ...base, password: '😀'.repeat(19) } }).success).toBe(false);
  });
});
