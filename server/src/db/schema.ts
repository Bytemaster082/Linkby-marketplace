import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  decimal,
  integer,
  timestamp,
  foreignKey,
} from 'drizzle-orm/pg-core';

/** Tracks the lifecycle of a product listing */
export const productStatusEnum = pgEnum('product_status', [
  'available',  // listed and open for offers
  'reserved',   // a counter-offer has been accepted; buyer can purchase
  'sold',       // purchase completed
]);

/** Who fired off a particular counter-offer in the chain */
export const offerTypeEnum = pgEnum('offer_type', [
  'buyer',   // buyer -> seller
  'seller',  // seller -> buyer
]);

/** Current state of a single counter-offer */
export const offerStatusEnum = pgEnum('offer_status', [
  'pending',   // awaiting a response
  'accepted',  // the other party said yes -> product reserved
  'countered', // a follow-up counter-offer was made
]);

/**
 * Users - both buyers and sellers live here.
 * There's no role distinction; anyone can sell or buy.
 */
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Products - what folks are selling.
 * `reservedForUserId` is set when a counter-offer is accepted, so only
 * that buyer can proceed to purchase while the product is reserved.
 */
export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  sellerId: uuid('seller_id')
    .references(() => users.id)
    .notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  status: productStatusEnum('status').default('available').notNull(),
  reservedForUserId: uuid('reserved_for_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * Product images - up to 5 per product, ordered by `displayOrder`.
 */
export const productImages = pgTable('product_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  imageUrl: text('image_url').notNull(),
  displayOrder: integer('display_order').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Counter-offers - the negotiation chain between a buyer and seller.
 *
 * Each offer is part of a per-buyer-per-product chain linked via
 * `parentOfferId`.  The chain looks like:
 *
 *   Buyer's initial offer (parentOfferId = null)
 *     -> Seller's counter (parentOfferId = buyer's offer)
 *       -> Buyer's counter (parentOfferId = seller's offer)
 *         -> …
 *
 * When someone "accepts", the offer's status flips to 'accepted' and
 * the product goes to 'reserved'.  No new offer row is created for an
 * acceptance - it's just a status change.
 */
export const counterOffers = pgTable(
  'counter_offers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    buyerId: uuid('buyer_id')
      .references(() => users.id)
      .notNull(),
    offeredBy: offerTypeEnum('offered_by').notNull(),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    status: offerStatusEnum('status').default('pending').notNull(),
    parentOfferId: uuid('parent_offer_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    parentOfferFk: foreignKey({
      columns: [table.parentOfferId],
      foreignColumns: [table.id],
    }),
  }),
);