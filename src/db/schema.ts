import { relations, sql } from 'drizzle-orm'
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  serial,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const productStatus = pgEnum('product_status', ['draft', 'published'])

export const productEventType = pgEnum('product_event_type', [
  'click',
  'rent',
  'buy',
])

export const feedbackCategory = pgEnum('feedback_category', [
  'service',
  'purchase',
  'rental',
])

export const sentimentLabel = pgEnum('sentiment_label', [
  'positive',
  'negative',
])

export const products = pgTable(
  'products',
  {
    id: serial().primaryKey(),
    name: text().notNull(),
    description: text().notNull(),
    price: bigint({ mode: 'number' }).notNull(),
    category: text().notNull(),
    specifications: jsonb()
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    compatibility: jsonb().$type<string[]>().notNull().default([]),
    imageUrl: text('image_url'),
    status: productStatus().notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('products_price_check', sql`${table.price} >= 0`),
    index('products_status_category_idx').on(table.status, table.category),
    index('products_category_idx').on(table.category),
  ],
)

export const productEvents = pgTable(
  'product_events',
  {
    id: serial().primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    eventType: productEventType('event_type').notNull(),
    sessionId: text('session_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('product_events_product_id_idx').on(table.productId),
    index('product_events_event_type_idx').on(table.eventType),
    index('product_events_session_created_idx').on(
      table.sessionId,
      table.createdAt,
    ),
    index('product_events_created_at_idx').on(table.createdAt),
  ],
)

export const feedbackInvites = pgTable('feedback_invites', {
  id: serial().primaryKey(),
  token: text().notNull().unique(),
  orderRef: text('order_ref').notNull().unique(),
  category: feedbackCategory().notNull(),
  itemName: text('item_name').notNull(),
  customerName: text('customer_name').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const feedback = pgTable(
  'feedback',
  {
    id: serial().primaryKey(),
    inviteId: integer('invite_id')
      .references(() => feedbackInvites.id, {
        onDelete: 'set null',
      })
      .unique(),
    orderRef: text('order_ref').notNull().unique(),
    category: feedbackCategory().notNull(),
    itemName: text('item_name').notNull(),
    customerName: text('customer_name').notNull(),
    rating: smallint().notNull(),
    message: text().notNull(),
    sentimentLabel: sentimentLabel('sentiment_label'),
    sentimentScore: real('sentiment_score'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('feedback_rating_check', sql`${table.rating} between 1 and 5`),
    check(
      'feedback_sentiment_score_check',
      sql`${table.sentimentScore} between 0 and 1`,
    ),
    index('feedback_category_created_idx').on(table.category, table.createdAt),
    index('feedback_rating_idx').on(table.rating),
    index('feedback_sentiment_label_idx').on(table.sentimentLabel),
    index('feedback_created_at_idx').on(table.createdAt),
  ],
)

export const productsRelations = relations(products, ({ many }) => ({
  events: many(productEvents),
}))

export const productEventsRelations = relations(productEvents, ({ one }) => ({
  product: one(products, {
    fields: [productEvents.productId],
    references: [products.id],
  }),
}))

export const feedbackInvitesRelations = relations(
  feedbackInvites,
  ({ one }) => ({
    feedback: one(feedback, {
      fields: [feedbackInvites.id],
      references: [feedback.inviteId],
    }),
  }),
)

export const feedbackRelations = relations(feedback, ({ one }) => ({
  invite: one(feedbackInvites, {
    fields: [feedback.inviteId],
    references: [feedbackInvites.id],
  }),
}))
