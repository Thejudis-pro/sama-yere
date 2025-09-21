import { 
  type User, type InsertUser,
  type Order, type InsertOrder,
  type Measurement, type InsertMeasurement,
  type VoiceRecording, type InsertVoiceRecording,
  type Image, type InsertImage,
  type Communication, type InsertCommunication,
  type Otp, type InsertOtp,
  type UserSession, type InsertUserSession,
  type OnboardingProfile, type InsertOnboardingProfile,
  users, orders, measurements, voiceRecordings, images, communications,
  otps, userSessions, onboardingProfiles
} from "@shared/schema";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq, and, sql, lt } from "drizzle-orm";

const neonSql = neon(process.env.DATABASE_URL!);
const db = drizzle(neonSql);

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User>;

  // Order operations
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByClient(clientId: string): Promise<Order[]>;
  getOrdersByTailor(tailorId: string): Promise<Order[]>;
  getAllOrders(): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, updates: Partial<InsertOrder>): Promise<Order>;
  deleteOrder(id: string): Promise<boolean>;
  
  // Measurement operations
  getMeasurementsByOrder(orderId: string): Promise<Measurement[]>;
  createMeasurement(measurement: InsertMeasurement): Promise<Measurement>;
  updateMeasurement(id: string, updates: Partial<InsertMeasurement>): Promise<Measurement>;

  // Voice recording operations
  getVoiceRecording(id: string): Promise<VoiceRecording | undefined>;
  getVoiceRecordingsByUser(userId: string): Promise<VoiceRecording[]>;
  getVoiceRecordingsByOrder(orderId: string): Promise<VoiceRecording[]>;
  createVoiceRecording(recording: InsertVoiceRecording): Promise<VoiceRecording>;
  updateVoiceRecording(id: string, updates: Partial<InsertVoiceRecording>): Promise<VoiceRecording>;

  // Image operations
  getImage(id: string): Promise<Image | undefined>;
  getImagesByOrder(orderId: string): Promise<Image[]>;
  createImage(image: InsertImage): Promise<Image>;
  updateImage(id: string, updates: Partial<InsertImage>): Promise<Image>;

  // Communication operations
  getCommunicationsByOrder(orderId: string): Promise<Communication[]>;
  createCommunication(communication: InsertCommunication): Promise<Communication>;

  // OTP operations
  createOtp(otp: InsertOtp): Promise<Otp>;
  getOtpByPhone(phone: string): Promise<Otp | undefined>;
  verifyOtp(phone: string, code: string): Promise<Otp | undefined>;
  deleteExpiredOtps(): Promise<number>;

  // User session operations
  createUserSession(session: InsertUserSession): Promise<UserSession>;
  getUserSession(token: string): Promise<UserSession | undefined>;
  deleteUserSession(token: string): Promise<boolean>;
  deleteExpiredSessions(): Promise<number>;

  // Onboarding operations
  getOnboardingProfile(userId: string): Promise<OnboardingProfile | undefined>;
  createOnboardingProfile(profile: InsertOnboardingProfile): Promise<OnboardingProfile>;
  updateOnboardingProfile(userId: string, updates: Partial<InsertOnboardingProfile>): Promise<OnboardingProfile>;
}

export class DatabaseStorage implements IStorage {
  constructor() {}

  // Helper method to check if database connection works
  async testConnection(): Promise<boolean> {
    try {
      await db.select().from(users).limit(1);
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values({
      ...insertUser,
      phone: insertUser.phone || null,
      email: insertUser.email || null,
      avatar: insertUser.avatar || null,
      language: insertUser.language || "wolof"
    }).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const result = await db.update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`User with id ${id} not found`);
    }
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Order operations
  async getOrder(id: string): Promise<Order | undefined> {
    const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    return result[0];
  }

  async getOrdersByClient(clientId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.clientId, clientId));
  }

  async getOrdersByTailor(tailorId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.tailorId, tailorId));
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const result = await db.insert(orders).values({
      ...insertOrder,
      tailorId: insertOrder.tailorId || null,
      customerPhone: insertOrder.customerPhone || null,
      fabric: insertOrder.fabric || null,
      notes: insertOrder.notes || null,
      totalAmount: insertOrder.totalAmount || null,
      progress: insertOrder.progress || 0,
      priority: insertOrder.priority || "medium",
      status: insertOrder.status || "pending"
    }).returning();
    return result[0];
  }

  async updateOrder(id: string, updates: Partial<InsertOrder>): Promise<Order> {
    const result = await db.update(orders)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Order with id ${id} not found`);
    }
    return result[0];
  }

  async deleteOrder(id: string): Promise<boolean> {
    const result = await db.delete(orders).where(eq(orders.id, id)).returning();
    return result.length > 0;
  }

  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders);
  }
  
  // Measurement operations
  async getMeasurementsByOrder(orderId: string): Promise<Measurement[]> {
    return await db.select().from(measurements).where(eq(measurements.orderId, orderId));
  }

  async createMeasurement(insertMeasurement: InsertMeasurement): Promise<Measurement> {
    const result = await db.insert(measurements).values({
      ...insertMeasurement,
      chest: insertMeasurement.chest || null,
      waist: insertMeasurement.waist || null,
      hips: insertMeasurement.hips || null,
      length: insertMeasurement.length || null,
      shoulders: insertMeasurement.shoulders || null,
      sleeves: insertMeasurement.sleeves || null,
      neck: insertMeasurement.neck || null,
      measurements: insertMeasurement.measurements || null,
      extractionMethod: insertMeasurement.extractionMethod || null
    }).returning();
    return result[0];
  }

  async updateMeasurement(id: string, updates: Partial<InsertMeasurement>): Promise<Measurement> {
    const result = await db.update(measurements)
      .set(updates)
      .where(eq(measurements.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Measurement with id ${id} not found`);
    }
    return result[0];
  }

  // Voice recording operations
  async getVoiceRecording(id: string): Promise<VoiceRecording | undefined> {
    const result = await db.select().from(voiceRecordings).where(eq(voiceRecordings.id, id)).limit(1);
    return result[0];
  }

  async getVoiceRecordingsByUser(userId: string): Promise<VoiceRecording[]> {
    return await db.select().from(voiceRecordings).where(eq(voiceRecordings.userId, userId));
  }

  async getVoiceRecordingsByOrder(orderId: string): Promise<VoiceRecording[]> {
    return await db.select().from(voiceRecordings).where(eq(voiceRecordings.orderId, orderId));
  }

  async createVoiceRecording(insertRecording: InsertVoiceRecording): Promise<VoiceRecording> {
    const result = await db.insert(voiceRecordings).values({
      ...insertRecording,
      orderId: insertRecording.orderId || null,
      transcription: insertRecording.transcription || null,
      extractedData: insertRecording.extractedData || null,
      processed: insertRecording.processed || false
    }).returning();
    return result[0];
  }

  async updateVoiceRecording(id: string, updates: Partial<InsertVoiceRecording>): Promise<VoiceRecording> {
    const result = await db.update(voiceRecordings)
      .set(updates)
      .where(eq(voiceRecordings.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Voice recording with id ${id} not found`);
    }
    return result[0];
  }

  // Image operations
  async getImage(id: string): Promise<Image | undefined> {
    const result = await db.select().from(images).where(eq(images.id, id)).limit(1);
    return result[0];
  }

  async getImagesByOrder(orderId: string): Promise<Image[]> {
    return await db.select().from(images).where(eq(images.orderId, orderId));
  }

  async createImage(insertImage: InsertImage): Promise<Image> {
    const result = await db.insert(images).values({
      ...insertImage,
      orderId: insertImage.orderId || null,
      extractedMeasurements: insertImage.extractedMeasurements || null,
      processed: insertImage.processed || false
    }).returning();
    return result[0];
  }

  async updateImage(id: string, updates: Partial<InsertImage>): Promise<Image> {
    const result = await db.update(images)
      .set(updates)
      .where(eq(images.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Image with id ${id} not found`);
    }
    return result[0];
  }

  // Communication operations
  async getCommunicationsByOrder(orderId: string): Promise<Communication[]> {
    return await db.select().from(communications).where(eq(communications.orderId, orderId));
  }

  async createCommunication(insertCommunication: InsertCommunication): Promise<Communication> {
    const result = await db.insert(communications).values({
      ...insertCommunication,
      status: insertCommunication.status || null
    }).returning();
    return result[0];
  }

  // OTP operations
  async createOtp(insertOtp: InsertOtp): Promise<Otp> {
    const result = await db.insert(otps).values({
      ...insertOtp,
      verified: insertOtp.verified || false
    }).returning();
    return result[0];
  }

  async getOtpByPhone(phone: string): Promise<Otp | undefined> {
    const result = await db.select().from(otps)
      .where(eq(otps.phone, phone))
      .orderBy(otps.createdAt)
      .limit(1);
    return result[0];
  }

  async verifyOtp(phone: string, code: string): Promise<Otp | undefined> {
    const now = new Date();
    const result = await db.select().from(otps)
      .where(and(
        eq(otps.phone, phone),
        eq(otps.code, code),
        eq(otps.verified, false)
      ));
    
    const validOtp = result.find((otp: Otp) => new Date(otp.expiresAt) > now);
    
    if (validOtp) {
      await db.update(otps)
        .set({ verified: true })
        .where(eq(otps.id, validOtp.id));
      return { ...validOtp, verified: true };
    }
    
    return undefined;
  }

  async deleteExpiredOtps(): Promise<number> {
    const now = new Date();
    const result = await db.delete(otps)
      .where(lt(otps.expiresAt, now))
      .returning();
    return result.length;
  }

  // User session operations
  async createUserSession(insertSession: InsertUserSession): Promise<UserSession> {
    const result = await db.insert(userSessions).values(insertSession).returning();
    return result[0];
  }

  async getUserSession(token: string): Promise<UserSession | undefined> {
    const result = await db.select().from(userSessions)
      .where(eq(userSessions.token, token))
      .limit(1);
    return result[0];
  }

  async deleteUserSession(token: string): Promise<boolean> {
    const result = await db.delete(userSessions)
      .where(eq(userSessions.token, token))
      .returning();
    return result.length > 0;
  }

  async deleteExpiredSessions(): Promise<number> {
    const now = new Date();
    const result = await db.delete(userSessions)
      .where(lt(userSessions.expiresAt, now))
      .returning();
    return result.length;
  }

  // Onboarding operations
  async getOnboardingProfile(userId: string): Promise<OnboardingProfile | undefined> {
    const result = await db.select().from(onboardingProfiles)
      .where(eq(onboardingProfiles.userId, userId))
      .limit(1);
    return result[0];
  }

  async createOnboardingProfile(insertProfile: InsertOnboardingProfile): Promise<OnboardingProfile> {
    const result = await db.insert(onboardingProfiles).values({
      ...insertProfile,
      completedOnboarding: insertProfile.completedOnboarding || false,
      skippedOnboarding: insertProfile.skippedOnboarding || false
    }).returning();
    return result[0];
  }

  async updateOnboardingProfile(userId: string, updates: Partial<InsertOnboardingProfile>): Promise<OnboardingProfile> {
    const result = await db.update(onboardingProfiles)
      .set(updates)
      .where(eq(onboardingProfiles.userId, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Onboarding profile for user ${userId} not found`);
    }
    return result[0];
  }
}

// Export a singleton instance
export const storage = new DatabaseStorage();