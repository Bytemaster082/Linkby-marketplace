import { db, schema } from '../db/index.ts';
import { eq, and, or, desc, asc, sql } from 'drizzle-orm';

export interface ProductListItem {
  id: string;
  name: string;
  price: string;
  status: string;
  createdAt: Date;
  seller: { id: string; name: string };
  firstImage: string | null;
}

export interface ProductWithDetails {
  id: string;
  name: string;
  description: string | null;
  price: string;
  status: 'available' | 'reserved' | 'sold';
  reservedForUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
  seller: { id: string; name: string };
  images: {
    id: string;
    imageUrl: string;
    displayOrder: number;
  }[];
  offers: {
    id: string;
    buyerId: string;
    buyerName: string;
    offeredBy: 'buyer' | 'seller';
    price: string;
    status: 'pending' | 'accepted' | 'countered';
    parentOfferId: string | null;
    createdAt: Date;
  }[];
}

/**
 * Fetch all products with their first image and seller info.
 */
export async function listProducts(): Promise<ProductListItem[]> {
  const results = await db
    .select({
      id: schema.products.id,
      name: schema.products.name,
      price: schema.products.price,
      status: schema.products.status,
      createdAt: schema.products.createdAt,
      seller: {
        id: schema.users.id,
        name: schema.users.name,
      },
      firstImage: sql<string | null>`
        (SELECT ${schema.productImages.imageUrl}
         FROM ${schema.productImages}
         WHERE ${schema.productImages.productId} = ${schema.products.id}
         ORDER BY ${schema.productImages.displayOrder} ASC
         LIMIT 1)
      `,
    })
    .from(schema.products)
    .innerJoin(schema.users, eq(schema.products.sellerId, schema.users.id))
    .orderBy(desc(schema.products.createdAt));

  return results;
}

/**
 * Get a single product with all its images and counter-offers.
 */
export async function getProductById(id: string): Promise<ProductWithDetails | null> {
  const [product] = await db
    .select({
      id: schema.products.id,
      name: schema.products.name,
      description: schema.products.description,
      price: schema.products.price,
      status: schema.products.status,
      reservedForUserId: schema.products.reservedForUserId,
      createdAt: schema.products.createdAt,
      updatedAt: schema.products.updatedAt,
      seller: {
        id: schema.users.id,
        name: schema.users.name,
      },
    })
    .from(schema.products)
    .innerJoin(schema.users, eq(schema.products.sellerId, schema.users.id))
    .where(eq(schema.products.id, id))
    .limit(1);

  if (!product) return null;

  const images = await db
    .select({
      id: schema.productImages.id,
      imageUrl: schema.productImages.imageUrl,
      displayOrder: schema.productImages.displayOrder,
    })
    .from(schema.productImages)
    .where(eq(schema.productImages.productId, product.id))
    .orderBy(asc(schema.productImages.displayOrder));

  const offers = await db
    .select({
      id: schema.counterOffers.id,
      buyerId: schema.counterOffers.buyerId,
      buyerName: schema.users.name,
      offeredBy: schema.counterOffers.offeredBy,
      price: schema.counterOffers.price,
      status: schema.counterOffers.status,
      parentOfferId: schema.counterOffers.parentOfferId,
      createdAt: schema.counterOffers.createdAt,
    })
    .from(schema.counterOffers)
    .innerJoin(schema.users, eq(schema.counterOffers.buyerId, schema.users.id))
    .where(eq(schema.counterOffers.productId, product.id))
    .orderBy(asc(schema.counterOffers.createdAt));

  return { ...product, images, offers } as ProductWithDetails;
}

/**
 * Create a new product listing.
 */
export async function createProduct(data: {
  sellerId: string;
  name: string;
  price: string;
  description: string | null;
}): Promise<{ id: string }> {
  const [product] = (await db
    .insert(schema.products)
    .values({
      sellerId: data.sellerId,
      name: data.name,
      price: data.price,
      description: data.description,
    })
    .returning()) as typeof schema.products.$inferSelect[];

  return { id: product.id };
}

/**
 * Purchase a product. Throws descriptive errors for invalid state
 * transitions.
 */
export async function purchaseProduct(
  productId: string,
  userId: string,
): Promise<void> {
  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, productId))
    .limit(1);

  if (!product) throw new PurchaseError('Product not found');
  if (product.sellerId === userId) throw new PurchaseError('You cannot purchase your own product');
  if (product.status === 'sold') throw new PurchaseError('This product has already been sold');

  if (product.status === 'available') {
    // Check if the buyer has an active negotiation
    const [pendingOffer] = await db
      .select({ id: schema.counterOffers.id })
      .from(schema.counterOffers)
      .where(
        and(
          eq(schema.counterOffers.productId, productId),
          eq(schema.counterOffers.buyerId, userId),
          eq(schema.counterOffers.offeredBy, 'buyer'),
          or(
            eq(schema.counterOffers.status, 'pending'),
            eq(schema.counterOffers.status, 'accepted'),
          ),
        ),
      )
      .limit(1);

    if (pendingOffer) {
      const [acceptedOffer] = await db
        .select({ id: schema.counterOffers.id })
        .from(schema.counterOffers)
        .where(
          and(
            eq(schema.counterOffers.productId, productId),
            eq(schema.counterOffers.buyerId, userId),
            eq(schema.counterOffers.offeredBy, 'buyer'),
            eq(schema.counterOffers.status, 'accepted'),
          ),
        )
        .limit(1);

      if (!acceptedOffer) {
        throw new PurchaseError(
          'You have a pending counter-offer. Please wait for the seller to respond, or your offer needs to be accepted first.',
        );
      }
    }
  }

  if (product.status === 'reserved') {
    if (product.reservedForUserId !== userId) {
      throw new PurchaseError('This product is reserved for another buyer');
    }
  }

  await db
    .update(schema.products)
    .set({ status: 'sold', updatedAt: sql`NOW()` })
    .where(eq(schema.products.id, productId));
}

export class PurchaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PurchaseError';
  }
}