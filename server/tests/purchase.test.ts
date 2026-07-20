/**
 * Integration tests for the direct purchase flow.
 *
 * Covers buying an available product (no negotiations), edge cases
 * like buying your own product, buying a sold product, and buying
 * with pending offers.
 */
import { describe, it, expect, beforeAll } from 'vitest';

const BASE = 'http://localhost:3001/api';

let aliceToken: string;
let bobToken: string;
let carolToken: string;

// Track product IDs we create
const productIds: string[] = [];

beforeAll(async () => {
  // Log in
  const [aliceRes, bobRes, carolRes] = await Promise.all([
    fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@example.com', password: 'password123' }),
    }),
    fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@example.com', password: 'password123' }),
    }),
    fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'carol@example.com', password: 'password123' }),
    }),
  ]);

  const aliceData = await aliceRes.json();
  const bobData = await bobRes.json();
  const carolData = await carolRes.json();

  aliceToken = aliceData.token;
  bobToken = bobData.token;
  carolToken = carolData.token;

  // Create 3 products by different sellers
  const sellers = [
    { token: aliceToken, name: 'Alice Item' },
    { token: bobToken, name: 'Bob Item' },
    { token: carolToken, name: 'Carol Item' },
  ];

  for (const seller of sellers) {
    const form = new FormData();
    form.append('name', seller.name);
    form.append('price', String(Math.floor(Math.random() * 200) + 50));
    form.append('description', `A test product sold by ${seller.name.split(' ')[0]}.`);

    const res = await fetch(`${BASE}/products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${seller.token}` },
      body: form,
    });
    const data = await res.json();
    productIds.push(data.product.id);
  }
});

describe('Direct purchase -- available product', () => {
  it('lets a different user buy an available product', async () => {
    // Bob buys Alice's product
    const res = await fetch(`${BASE}/products/${productIds[0]}/purchase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });
});

describe('Edge cases', () => {
  it('prevents a seller from buying their own product', async () => {
    // Create a new product for this test
    const form = new FormData();
    form.append('name', 'Self-buy test item');
    form.append('price', '50');
    form.append('description', 'Testing self-purchase prevention.');

    const prodRes = await fetch(`${BASE}/products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: form,
    });
    const { product } = await prodRes.json();

    const res = await fetch(`${BASE}/products/${product.id}/purchase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${aliceToken}` },
    });

    expect(res.status).toBe(403);
  });

  it('prevents buying a product that is already sold', async () => {
    // productIds[0] was already bought by Bob in the previous test
    const res = await fetch(`${BASE}/products/${productIds[0]}/purchase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${carolToken}` },
    });

    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('sold');
  });

  it('allows a direct purchase when no counter-offers exist', async () => {
    // Carol buys Bob's product (which has no offers)
    const res = await fetch(`${BASE}/products/${productIds[1]}/purchase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${carolToken}` },
    });

    expect(res.status).toBe(200);
  });
});