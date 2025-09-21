import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table - supports both tailors and clients
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  role: text("role").notNull(), // 'tailor' | 'client'
  language: text("language").default("wolof"), // 'wolof' | 'french'
  avatar: text("avatar"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Orders table - core business entity
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").notNull().references(() => users.id),
  tailorId: varchar("tailor_id").references(() => users.id),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  outfitType: text("outfit_type").notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'measuring' | 'cutting' | 'sewing' | 'ready' | 'completed' | 'urgent'
  priority: text("priority").default("medium"), // 'low' | 'medium' | 'high'
  deliveryDate: timestamp("delivery_date").notNull(),
  fabric: text("fabric"),
  notes: text("notes"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  progress: integer("progress").default(0), // 0-100
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Measurements table - body measurements for orders
export const measurements = pgTable("measurements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  chest: decimal("chest", { precision: 5, scale: 1 }),
  waist: decimal("waist", { precision: 5, scale: 1 }),
  hips: decimal("hips", { precision: 5, scale: 1 }),
  length: decimal("length", { precision: 5, scale: 1 }),
  shoulders: decimal("shoulders", { precision: 5, scale: 1 }),
  sleeves: decimal("sleeves", { precision: 5, scale: 1 }),
  neck: decimal("neck", { precision: 5, scale: 1 }),
  measurements: jsonb("measurements"), // Additional measurements as JSON
  extractionMethod: text("extraction_method"), // 'voice' | 'photo' | 'manual'
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Voice recordings table - for voice orders and communications
export const voiceRecordings = pgTable("voice_recordings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  orderId: varchar("order_id").references(() => orders.id),
  audioUrl: text("audio_url").notNull(), // Object storage path
  fileName: text("file_name"), // Original filename
  fileSize: integer("file_size"), // File size in bytes
  mimeType: text("mime_type"), // MIME type (audio/wav, audio/mp3, etc.)
  transcription: text("transcription"),
  language: text("language").notNull(), // 'wolof' | 'french'
  extractedData: jsonb("extracted_data"), // Parsed order info from AI
  processed: boolean("processed").default(false),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Images table - for photo measurements and references
export const images = pgTable("images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").references(() => orders.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  imageUrl: text("image_url").notNull(), // Object storage path
  fileName: text("file_name"), // Original filename
  fileSize: integer("file_size"), // File size in bytes
  mimeType: text("mime_type"), // MIME type (image/jpeg, image/png, etc.)
  imageType: text("image_type").notNull(), // 'measurement' | 'fabric' | 'reference'
  extractedMeasurements: jsonb("extracted_measurements"), // AI-extracted measurements
  processed: boolean("processed").default(false),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Communications table - SMS/WhatsApp messages
export const communications = pgTable("communications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  recipientId: varchar("recipient_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  messageType: text("message_type").notNull(), // 'sms' | 'whatsapp' | 'voice' | 'system'
  status: text("status").default("sent"), // 'sent' | 'delivered' | 'failed'
  sentAt: timestamp("sent_at").default(sql`now()`).notNull(),
});

// OTP table - for phone authentication
export const otps = pgTable("otps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phone: text("phone").notNull(),
  code: text("code").notNull(),
  verified: boolean("verified").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// User sessions table - for JWT session management
export const userSessions = pgTable("user_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  token: text("token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  lastUsed: timestamp("last_used").default(sql`now()`).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Onboarding profiles table - for user onboarding data
export const onboardingProfiles = pgTable("onboarding_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  workshopName: text("workshop_name"), // For tailors
  workshopLocation: text("workshop_location"), // For tailors
  firstName: text("first_name"), // For clients
  completedOnboarding: boolean("completed_onboarding").default(false),
  skippedOnboarding: boolean("skipped_onboarding").default(false),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMeasurementSchema = createInsertSchema(measurements).omit({
  id: true,
  createdAt: true,
});

export const insertVoiceRecordingSchema = createInsertSchema(voiceRecordings).omit({
  id: true,
  createdAt: true,
});

export const insertImageSchema = createInsertSchema(images).omit({
  id: true,
  createdAt: true,
});

export const insertCommunicationSchema = createInsertSchema(communications).omit({
  id: true,
  sentAt: true,
});

export const insertOtpSchema = createInsertSchema(otps).omit({
  id: true,
  createdAt: true,
});

export const insertUserSessionSchema = createInsertSchema(userSessions).omit({
  id: true,
  createdAt: true,
  lastUsed: true,
});

export const insertOnboardingProfileSchema = createInsertSchema(onboardingProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type Measurement = typeof measurements.$inferSelect;
export type InsertMeasurement = z.infer<typeof insertMeasurementSchema>;

export type VoiceRecording = typeof voiceRecordings.$inferSelect;
export type InsertVoiceRecording = z.infer<typeof insertVoiceRecordingSchema>;

export type Image = typeof images.$inferSelect;
export type InsertImage = z.infer<typeof insertImageSchema>;

export type Communication = typeof communications.$inferSelect;
export type InsertCommunication = z.infer<typeof insertCommunicationSchema>;

export type Otp = typeof otps.$inferSelect;
export type InsertOtp = z.infer<typeof insertOtpSchema>;

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = z.infer<typeof insertUserSessionSchema>;

export type OnboardingProfile = typeof onboardingProfiles.$inferSelect;
export type InsertOnboardingProfile = z.infer<typeof insertOnboardingProfileSchema>;
