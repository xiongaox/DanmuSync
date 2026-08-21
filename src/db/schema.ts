import { sqliteTable, integer } from 'drizzle-orm/sqlite-core';

export const offsets = sqliteTable('offsets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tmdbId: integer('tmdb_id').notNull(),
  season: integer('season'), // nullable for global offset
  episode: integer('episode'), // nullable for global offset
  offsetInSeconds: integer('offset_in_seconds').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});
