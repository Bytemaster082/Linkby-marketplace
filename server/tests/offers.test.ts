import { describe, it, expect, beforeAll } from 'vitest';

const BASE = 'http://localhost:3001/api';

// We'll reuse tokens across tests within a describe block
let aliceToken: string;
let bobToken: string;
let carolToken: string;
let testProductId: string;

beforeAll(async () => {
  // Log in as the three test users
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

  // Create a test product (Alice sells)
  const formData = new FormData();
  formData.append('name', 'Test Widget -- Offer Testing');
  formData.append('price', '100');
  formData.append('description', 'A widget for testing offers.');

  const prodRes = await fetch(`${BASE}/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${aliceToken}` },
    body: formData,
  });
  const prodData = await prodRes.json();
  testProductId = prodData.product.id;

  expect(testProductId).toBeDefined();
});

describe('Counter-offer flow', () => {
  it('lets a buyer make an initial offer', async () => {
    const res = await fetch(`${BASE}/products/${testProductId}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bobToken}`,
      },
      body: JSON.stringify({ price: 80 }),
    });
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.offer).toBeDefined();
    expect(data.offer.offeredBy).toBe('buyer');
    expect(data.offer.price).toBe('80.00');
    expect(data.offer.status).toBe('pending');
  });

  it('prevents a buyer from making a second initial offer', async () => {
    const res = await fetch(`${BASE}/products/${testProductId}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bobToken}`,
      },
      body: JSON.stringify({ price: 70 }),
    });

    expect(res.status).toBe(400);
  });

  it('lets the seller counter a buyer offer', async () => {
    // Get the latest offer Bob made
    const prodRes = await fetch(`${BASE}/products/${testProductId}`, {
      headers: { Authorization: `Bearer ${aliceToken}` },
    });
    const prodData = await prodRes.json();
    const bobOffer = prodData.product.offers.find(
      (o: any) => o.buyerName === 'Bob' && o.offeredBy === 'buyer',
    );

    const res = await fetch(
      `${BASE}/products/${testProductId}/offers/${bobOffer.id}/counter`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aliceToken}`,
        },
        body: JSON.stringify({ price: 90 }),
      },
    );
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.offer.offeredBy).toBe('seller');
    expect(data.offer.price).toBe('90.00');
    expect(data.offer.parentOfferId).toBe(bobOffer.id);
  });

  it('lets the buyer accept the seller counter-offer', async () => {
    // Get the seller's counter-offer
    const prodRes = await fetch(`${BASE}/products/${testProductId}`, {
      headers: { Authorization: `Bearer ${bobToken}` },
    });
    const prodData = await prodRes.json();
    const sellerCounter = prodData.product.offers.find(
      (o: any) => o.offeredBy === 'seller' && o.status === 'pending',
    );

    const res = await fetch(
      `${BASE}/products/${testProductId}/offers/${sellerCounter.id}/accept`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${bobToken}` },
      },
    );

    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);

    // Verify the product is now reserved for Bob
    const updatedRes = await fetch(`${BASE}/products/${testProductId}`, {
      headers: { Authorization: `Bearer ${bobToken}` },
    });
    const updatedData = await updatedRes.json();
    expect(updatedData.product.status).toBe('reserved');
    expect(updatedData.product.reservedForUserId).toBeDefined();
  });

  it('prevents another buyer from purchasing a reserved product', async () => {
    const res = await fetch(`${BASE}/products/${testProductId}/purchase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${carolToken}` },
    });

    expect(res.status).toBe(403);
  });

  it('lets the reserved buyer purchase the product', async () => {
    const res = await fetch(`${BASE}/products/${testProductId}/purchase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
    });

    expect(res.status).toBe(200);

    // Verify it's sold
    const updatedRes = await fetch(`${BASE}/products/${testProductId}`, {
      headers: { Authorization: `Bearer ${bobToken}` },
    });
    const updatedData = await updatedRes.json();
    expect(updatedData.product.status).toBe('sold');
  });
});