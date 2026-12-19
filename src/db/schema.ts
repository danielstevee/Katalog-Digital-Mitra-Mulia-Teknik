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
  uniqueIndex,
} from 'drizzle-orm/pg-core'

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
  'neutral',
])

/**
 * Sumber data utama katalog produk.
 * category menggunakan nilai mentah dari kolom Kategori pada XLSX MMT.
 * price berasal dari nilai pada seed frontend lama; tetap nullable untuk produk
 * baru yang belum memiliki harga. imageUrl nullable sampai foto diunggah.
 */
export const products = pgTable(
  'products',
  {
    id: serial().primaryKey(),
    category: text().notNull(),
    name: text().notNull(),
    description: text().notNull(),
    price: bigint({ mode: 'number' }),
    imageUrl: text('image_url'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('products_price_check', sql`${table.price} >= 0`),
    index('products_category_idx').on(table.category),
  ],
)

/**
 * Hasil model Data Science untuk halaman "Produk Relevan".
 * Hanya rekomendasi bertipe product yang dimasukkan ke tabel ini.
 */
export const productRecommendations = pgTable(
  'product_recommendations',
  {
    id: serial().primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    recommendedProductId: integer('recommended_product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    rank: smallint().notNull(),
    score: real().notNull(),
    reason: text().notNull(),
    generatedAt: timestamp('generated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'product_recommendations_rank_check',
      sql`${table.rank} between 1 and 10`,
    ),
    check(
      'product_recommendations_score_check',
      sql`${table.score} between 0 and 1`,
    ),
    check(
      'product_recommendations_not_self_check',
      sql`${table.productId} <> ${table.recommendedProductId}`,
    ),
    uniqueIndex('product_recommendations_product_rank_uidx').on(
      table.productId,
      table.rank,
    ),
    uniqueIndex('product_recommendations_pair_uidx').on(
      table.productId,
      table.recommendedProductId,
    ),
    index('product_recommendations_recommended_id_idx').on(
      table.recommendedProductId,
    ),
  ],
)

/**
 * Riwayat minat pengunjung untuk rekomendasi "Sering dicari bersama".
 * click = halaman detail produk dibuka; rent/buy = tombol Sewa/Beli diklik (niat, bukan transaksi).
 * Satu session_id = satu kunjungan; produk dalam sesi yang sama dianggap "dicari bersama".
 */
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
).enableRLS()

/**
 * Hasil training rekomendasi (skor "sering dicari bersama") dari services/recommendation.
 * Ditulis train.py tiap malam, dibaca layanan rekomendasi. Satu baris per nama artefak.
 */
export const recommendationArtifacts = pgTable('recommendation_artifacts', {
  name: text().primaryKey(),
  payload: jsonb().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS()

/**
 * Klik tombol WhatsApp oleh pengunjung. productId nullable karena klik dari
 * halaman Kontak tidak terikat produk tertentu. source menunjukkan titik klik.
 */
export const whatsappClicks = pgTable(
  'whatsapp_clicks',
  {
    id: serial().primaryKey(),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    source: text().notNull().default('unknown'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('whatsapp_clicks_product_id_idx').on(table.productId),
    index('whatsapp_clicks_created_at_idx').on(table.createdAt),
  ],
).enableRLS()

export const feedbackInvites = pgTable(
  'feedback_invites',
  {
    id: serial().primaryKey(),
    token: text().notNull().unique(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    orderRef: text('order_ref').notNull().unique(),
    category: feedbackCategory().notNull(),
    itemName: text('item_name').notNull(),
    customerName: text('customer_name').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('feedback_invites_product_id_idx').on(table.productId),
    index('feedback_invites_created_at_idx').on(table.createdAt),
  ],
)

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

export const pin = pgTable(
  'pin',
  {
    id: serial().primaryKey(),
    pin: text().notNull(),
    label: text().notNull().default('default'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex('pin_label_uidx').on(table.label)],
).enableRLS()

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: serial().primaryKey(),
    pinId: integer('pin_id')
      .notNull()
      .references(() => pin.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [index('admin_sessions_pin_id_idx').on(table.pinId)],
).enableRLS()

export const productsRelations = relations(products, ({ many }) => ({
  events: many(productEvents),
  feedbackInvites: many(feedbackInvites),
  recommendations: many(productRecommendations, {
    relationName: 'product_recommendations_source',
  }),
  recommendedIn: many(productRecommendations, {
    relationName: 'product_recommendations_target',
  }),
}))

export const productRecommendationsRelations = relations(
  productRecommendations,
  ({ one }) => ({
    product: one(products, {
      fields: [productRecommendations.productId],
      references: [products.id],
      relationName: 'product_recommendations_source',
    }),
    recommendedProduct: one(products, {
      fields: [productRecommendations.recommendedProductId],
      references: [products.id],
      relationName: 'product_recommendations_target',
    }),
  }),
)

export const productEventsRelations = relations(productEvents, ({ one }) => ({
  product: one(products, {
    fields: [productEvents.productId],
    references: [products.id],
  }),
}))

export const feedbackInvitesRelations = relations(
  feedbackInvites,
  ({ one }) => ({
    product: one(products, {
      fields: [feedbackInvites.productId],
      references: [products.id],
    }),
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

export const pinRelations = relations(pin, ({ many }) => ({
  sessions: many(adminSessions),
}))

export const adminSessionsRelations = relations(adminSessions, ({ one }) => ({
  pin: one(pin, {
    fields: [adminSessions.pinId],
    references: [pin.id],
  }),
}))
