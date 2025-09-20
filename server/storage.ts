import { 
  type User, type InsertUser,
  type Order, type InsertOrder,
  type Measurement, type InsertMeasurement,
  type VoiceRecording, type InsertVoiceRecording,
  type Image, type InsertImage,
  type Communication, type InsertCommunication
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User>;

  // Order operations
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByClient(clientId: string): Promise<Order[]>;
  getOrdersByTailor(tailorId: string): Promise<Order[]>;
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
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private orders: Map<string, Order>;
  private measurements: Map<string, Measurement>;
  private voiceRecordings: Map<string, VoiceRecording>;
  private images: Map<string, Image>;
  private communications: Map<string, Communication>;

  constructor() {
    this.users = new Map();
    this.orders = new Map();
    this.measurements = new Map();
    this.voiceRecordings = new Map();
    this.images = new Map();
    this.communications = new Map();
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.phone === phone);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: now, 
      updatedAt: now,
      phone: insertUser.phone || null,
      email: insertUser.email || null,
      avatar: insertUser.avatar || null,
      language: insertUser.language || "wolof"
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const existing = this.users.get(id);
    if (!existing) {
      throw new Error(`User with id ${id} not found`);
    }
    
    const updated: User = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.users.set(id, updated);
    return updated;
  }

  // Order operations
  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getOrdersByClient(clientId: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => order.clientId === clientId);
  }

  async getOrdersByTailor(tailorId: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => order.tailorId === tailorId);
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const now = new Date();
    const order: Order = { 
      ...insertOrder, 
      id, 
      createdAt: now, 
      updatedAt: now,
      tailorId: insertOrder.tailorId || null,
      customerPhone: insertOrder.customerPhone || null,
      fabric: insertOrder.fabric || null,
      notes: insertOrder.notes || null,
      totalAmount: insertOrder.totalAmount || null,
      status: insertOrder.status || "pending",
      priority: insertOrder.priority || "medium",
      progress: insertOrder.progress || 0
    };
    this.orders.set(id, order);
    return order;
  }

  async updateOrder(id: string, updates: Partial<InsertOrder>): Promise<Order> {
    const existing = this.orders.get(id);
    if (!existing) {
      throw new Error(`Order with id ${id} not found`);
    }

    const updated: Order = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.orders.set(id, updated);
    return updated;
  }

  async deleteOrder(id: string): Promise<boolean> {
    return this.orders.delete(id);
  }

  // Measurement operations
  async getMeasurementsByOrder(orderId: string): Promise<Measurement[]> {
    return Array.from(this.measurements.values()).filter(m => m.orderId === orderId);
  }

  async createMeasurement(insertMeasurement: InsertMeasurement): Promise<Measurement> {
    const id = randomUUID();
    const measurement: Measurement = { 
      ...insertMeasurement, 
      id, 
      createdAt: new Date(),
      chest: insertMeasurement.chest || null,
      waist: insertMeasurement.waist || null,
      hips: insertMeasurement.hips || null,
      length: insertMeasurement.length || null,
      shoulders: insertMeasurement.shoulders || null,
      sleeves: insertMeasurement.sleeves || null,
      neck: insertMeasurement.neck || null,
      measurements: insertMeasurement.measurements || null,
      extractionMethod: insertMeasurement.extractionMethod || null
    };
    this.measurements.set(id, measurement);
    return measurement;
  }

  async updateMeasurement(id: string, updates: Partial<InsertMeasurement>): Promise<Measurement> {
    const existing = this.measurements.get(id);
    if (!existing) {
      throw new Error(`Measurement with id ${id} not found`);
    }

    const updated: Measurement = { ...existing, ...updates };
    this.measurements.set(id, updated);
    return updated;
  }

  // Voice recording operations
  async getVoiceRecording(id: string): Promise<VoiceRecording | undefined> {
    return this.voiceRecordings.get(id);
  }

  async getVoiceRecordingsByUser(userId: string): Promise<VoiceRecording[]> {
    return Array.from(this.voiceRecordings.values()).filter(vr => vr.userId === userId);
  }

  async getVoiceRecordingsByOrder(orderId: string): Promise<VoiceRecording[]> {
    return Array.from(this.voiceRecordings.values()).filter(vr => vr.orderId === orderId);
  }

  async createVoiceRecording(insertRecording: InsertVoiceRecording): Promise<VoiceRecording> {
    const id = randomUUID();
    const recording: VoiceRecording = { 
      ...insertRecording, 
      id, 
      createdAt: new Date(),
      orderId: insertRecording.orderId || null,
      transcription: insertRecording.transcription || null,
      extractedData: insertRecording.extractedData || null,
      processed: insertRecording.processed || false
    };
    this.voiceRecordings.set(id, recording);
    return recording;
  }

  async updateVoiceRecording(id: string, updates: Partial<InsertVoiceRecording>): Promise<VoiceRecording> {
    const existing = this.voiceRecordings.get(id);
    if (!existing) {
      throw new Error(`Voice recording with id ${id} not found`);
    }

    const updated: VoiceRecording = { ...existing, ...updates };
    this.voiceRecordings.set(id, updated);
    return updated;
  }

  // Image operations
  async getImage(id: string): Promise<Image | undefined> {
    return this.images.get(id);
  }

  async getImagesByOrder(orderId: string): Promise<Image[]> {
    return Array.from(this.images.values()).filter(img => img.orderId === orderId);
  }

  async createImage(insertImage: InsertImage): Promise<Image> {
    const id = randomUUID();
    const image: Image = { 
      ...insertImage, 
      id, 
      createdAt: new Date(),
      orderId: insertImage.orderId || null,
      extractedMeasurements: insertImage.extractedMeasurements || null,
      processed: insertImage.processed || false
    };
    this.images.set(id, image);
    return image;
  }

  async updateImage(id: string, updates: Partial<InsertImage>): Promise<Image> {
    const existing = this.images.get(id);
    if (!existing) {
      throw new Error(`Image with id ${id} not found`);
    }

    const updated: Image = { ...existing, ...updates };
    this.images.set(id, updated);
    return updated;
  }

  // Communication operations
  async getCommunicationsByOrder(orderId: string): Promise<Communication[]> {
    return Array.from(this.communications.values()).filter(c => c.orderId === orderId);
  }

  async createCommunication(insertCommunication: InsertCommunication): Promise<Communication> {
    const id = randomUUID();
    const communication: Communication = { 
      ...insertCommunication, 
      id, 
      sentAt: new Date(),
      status: insertCommunication.status || "sent"
    };
    this.communications.set(id, communication);
    return communication;
  }
}

export const storage = new MemStorage();
