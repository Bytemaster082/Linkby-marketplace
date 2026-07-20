/**
 * Offer service -- business logic for the counter-offer negotiation chain.
 *
 * Handles making initial offers, countering, and accepting.  The
 * negotiation model is a linked list where each offer points back
 * to the one it responds to via `parentOfferId`.
 */
import { db, schema } from '../db/index.ts';
import { eq, and, desc, sql } from 'drizzle-orm';

async function getLatestOffer(productId: string, buyerId: string) {
  const [offer] = await db
    .select()
    .from(schema.counterOffers)
    .where(
      and(
        eq(schema.counterOffers.productId, productId),
        eq(schema.counterOffers.buyerId, buyerId),
      ),
    )
    .orderBy(desc(schema.counterOffers.createdAt))
    .limit(1);

  return offer ?? null;
}

/**
 * Create an initial counter-offer from a buyer to a seller.
 */
export async function createInitialOffer(
  productId: string,
  buyerId: string,
  price: number,
): Promise<{ id: string }> {
  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, productId))
    .limit(1);

  if (!product) throw new OfferError('Product not found');
  if (product.sellerId === buyerId) throw new OfferError('You cannot make an offer on your own product');
  if (product.status !== 'available') throw new OfferError('This product is no longer available for offers');

  // A buyer can only have one active negotiation chain per product
  const existing = await getLatestOffer(productId, buyerId);
  if (existing && existing.offeredBy === 'buyer') {
    throw new OfferError('You have already made an offer on this product. Use the negotiation history to respond.');
  }

  const [offer] = (await db
    .insert(schema.counterOffers)
    .values({
      productId,
      buyerId,
      offeredBy: 'buyer',
      price: String(price.toFixed(2)),
      status: 'pending',
    })
    .returning()) as typeof schema.counterOffers.$inferSelect[];

  return { id: offer.id };
}

/**
 * Counter an existing offer -- the other party responds with a new price.
 */
export async function counterOffer(
  productId: string,
  offerId: string,
  userId: string,
  price: number,
): Promise<{ id: string }> {
  const [targetOffer] = await db
    .select()
    .from(schema.counterOffers)
    .where(eq(schema.counterOffers.id, offerId))
    .limit(1);

  if (!targetOffer) throw new OfferError('Offer not found');

  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, productId))
    .limit(1);

  if (!product) throw new OfferError('Product not found');
  if (product.status !== 'available') throw new OfferError('This product is no longer available for negotiation');

  const isSeller = product.sellerId === userId;
  const isBuyer = targetOffer.buyerId === userId;

  if (isSeller && targetOffer.offeredBy === 'seller') {
    throw new OfferError('You cannot counter your own counter-offer');
  }
  if (isBuyer && targetOffer.offeredBy === 'buyer') {
    throw new OfferError('You cannot counter your own offer');
  }
  if (!isSeller && !isBuyer) {
    throw new OfferError('You are not part of this negotiation');
  }

  // Mark the old offer as countered
  await db
    .update(schema.counterOffers)
    .set({ status: 'countered' })
    .where(eq(schema.counterOffers.id, offerId));

  // Create the new counter-offer
  const [newOffer] = (await db
    .insert(schema.counterOffers)
    .values({
      productId,
      buyerId: targetOffer.buyerId,
      offeredBy: isSeller ? 'seller' : 'buyer',
      price: String(price.toFixed(2)),
      status: 'pending',
      parentOfferId: offerId,
    })
    .returning()) as typeof schema.counterOffers.$inferSelect[];

  return { id: newOffer.id };
}

/**
 * Accept an offer -- reserves the product for the buyer.
 */
export async function acceptOffer(
  productId: string,
  offerId: string,
  userId: string,
): Promise<void> {
  const [targetOffer] = await db
    .select()
    .from(schema.counterOffers)
    .where(eq(schema.counterOffers.id, offerId))
    .limit(1);

  if (!targetOffer) throw new OfferError('Offer not found');

  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, productId))
    .limit(1);

  if (!product) throw new OfferError('Product not found');
  if (product.status !== 'available') throw new OfferError('This product is no longer available');

  const isSeller = product.sellerId === userId;
  const isBuyer = targetOffer.buyerId === userId;

  if (isSeller && targetOffer.offeredBy === 'seller') {
    throw new OfferError('You cannot accept your own counter-offer');
  }
  if (isBuyer && targetOffer.offeredBy === 'buyer') {
    throw new OfferError('You cannot accept your own offer');
  }
  if (!isSeller && !isBuyer) {
    throw new OfferError('You are not part of this negotiation');
  }

  // Mark the offer as accepted and reserve the product
  await db
    .update(schema.counterOffers)
    .set({ status: 'accepted' })
    .where(eq(schema.counterOffers.id, offerId));

  await db
    .update(schema.products)
    .set({
      status: 'reserved',
      reservedForUserId: targetOffer.buyerId,
      updatedAt: sql`NOW()`,
    })
    .where(eq(schema.products.id, productId));
}

export class OfferError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OfferError';
  }
}