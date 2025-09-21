import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { z } from "zod";
import { storage } from "./storage";
import { openaiService } from "./services/openai";
import { fileService } from "./services/fileService";
import { authService } from "./services/auth";
import { authenticateToken, requireTailor, requireClient, optionalAuth, type AuthenticatedRequest } from "./middleware/auth";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { jobQueue, JobType } from "./services";
import { 
  insertUserSchema, 
  insertOrderSchema, 
  insertVoiceRecordingSchema,
  insertImageSchema,
  insertMeasurementSchema,
  insertOnboardingProfileSchema
} from "@shared/schema";

// Create a validation schema for onboarding that excludes userId (since it's added by the server)
const onboardingRequestSchema = insertOnboardingProfileSchema.omit({ userId: true });

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Utility function for error handling
const asyncHandler = (fn: (req: Request, res: Response, next: any) => Promise<any>) => 
  (req: Request, res: Response, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// Validation middleware
const validate = (schema: z.ZodSchema) => (req: Request, res: Response, next: Function) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: "Validation failed", details: error });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // ========== AUTHENTICATION ROUTES ==========
  
  // Send OTP for phone verification
  app.post("/api/auth/send-otp", asyncHandler(async (req: Request, res: Response) => {
    const { phone, role } = req.body;
    
    if (!phone || !role || !['client', 'tailor'].includes(role)) {
      return res.status(400).json({ 
        error: "Numéro de téléphone et rôle requis (client ou tailor)" 
      });
    }

    const result = await authService.sendOtp(phone);
    
    if (result.success) {
      res.json({ message: result.message });
    } else {
      res.status(500).json({ error: result.message });
    }
  }));

  // Verify OTP and login/register
  app.post("/api/auth/verify-otp", asyncHandler(async (req: Request, res: Response) => {
    const { phone, code, role } = req.body;
    
    if (!phone || !code || !role || !['client', 'tailor'].includes(role)) {
      return res.status(400).json({ 
        error: "Numéro de téléphone, code et rôle requis" 
      });
    }

    const result = await authService.verifyOtpAndLogin(phone, code, role);
    
    if (result.success) {
      res.json({
        user: result.user,
        token: result.token,
        message: result.message
      });
    } else {
      res.status(400).json({ error: result.message });
    }
  }));

  // Verify current token (for session validation)
  app.get("/api/auth/verify", authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    res.json({
      valid: true,
      user: req.user?.userData,
      role: req.user?.role
    });
  }));

  // Logout (delete session)
  app.post("/api/auth/logout", authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token) {
      await authService.logout(token);
    }
    
    res.json({ message: "Déconnexion réussie" });
  }));

  // ========== ONBOARDING ROUTES ==========
  
  // Get onboarding profile
  app.get("/api/onboarding/profile", authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const profile = await storage.getOnboardingProfile(userId);
    res.json(profile || null);
  }));

  // Create/update onboarding profile
  app.post("/api/onboarding/profile", authenticateToken, validate(onboardingRequestSchema), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const existingProfile = await storage.getOnboardingProfile(userId);
    
    if (existingProfile) {
      const updatedProfile = await storage.updateOnboardingProfile(userId, req.body);
      res.json(updatedProfile);
    } else {
      const profile = await storage.createOnboardingProfile({
        userId,
        ...req.body
      });
      res.json(profile);
    }
  }));

  // Skip onboarding
  app.post("/api/onboarding/skip", authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const existingProfile = await storage.getOnboardingProfile(userId);
    
    if (existingProfile) {
      await storage.updateOnboardingProfile(userId, { skippedOnboarding: true });
    } else {
      await storage.createOnboardingProfile({
        userId,
        skippedOnboarding: true
      });
    }
    
    res.json({ message: "Onboarding ignoré" });
  }));

  // ========== USER ROUTES ==========
  
  // Create new user
  app.post("/api/users", validate(insertUserSchema), asyncHandler(async (req: Request, res: Response) => {
    const user = await storage.createUser(req.body);
    res.status(201).json(user);
  }));

  // Get user by ID
  app.get("/api/users/:id", asyncHandler(async (req: Request, res: Response) => {
    const user = await storage.getUser(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  }));

  // Update user
  app.put("/api/users/:id", asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      res.json(user);
    } catch (error) {
      res.status(404).json({ error: "User not found" });
    }
  }));

  // ========== ORDER ROUTES ==========

  // Get all orders with optional filtering (authenticated users only)
  app.get("/api/orders", authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { userId, status } = req.query;
    const currentUser = req.user!;
    
    let orders: any[] = [];
    
    if (userId) {
      // Only allow users to see their own orders unless they're a tailor
      if (userId !== currentUser.userId && currentUser.role !== 'tailor') {
        return res.status(403).json({ error: "Accès non autorisé" });
      }
      // Get orders by client or tailor
      const clientOrders = await storage.getOrdersByClient(userId as string);
      const tailorOrders = await storage.getOrdersByTailor(userId as string);
      orders = [...clientOrders, ...tailorOrders];
    } else {
      // Only tailors can see all orders
      if (currentUser.role !== 'tailor') {
        return res.status(403).json({ error: "Accès réservé aux tailleurs" });
      }
      orders = await storage.getAllOrders();
    }
    
    // Filter by status if provided
    if (status) {
      orders = orders.filter(order => order.status === status);
    }
    
    res.json(orders);
  }));

  // Get orders by client
  app.get("/api/orders/client/:clientId", asyncHandler(async (req: Request, res: Response) => {
    const orders = await storage.getOrdersByClient(req.params.clientId);
    res.json(orders);
  }));

  // Get orders by tailor
  app.get("/api/orders/tailor/:tailorId", asyncHandler(async (req: Request, res: Response) => {
    const orders = await storage.getOrdersByTailor(req.params.tailorId);
    res.json(orders);
  }));

  // Get users endpoint (admin/tailor only)
  app.get("/api/users", authenticateToken, requireTailor, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const users = await storage.getAllUsers();
    res.json(users);
  }));

  // Get single order
  app.get("/api/orders/:id", asyncHandler(async (req: Request, res: Response) => {
    const order = await storage.getOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    // Get related data
    const measurements = await storage.getMeasurementsByOrder(req.params.id);
    const voiceRecordings = await storage.getVoiceRecordingsByOrder(req.params.id);
    const images = await storage.getImagesByOrder(req.params.id);
    
    res.json({
      ...order,
      measurements,
      voiceRecordings,
      images
    });
  }));

  // Create order
  app.post("/api/orders", validate(insertOrderSchema), asyncHandler(async (req: Request, res: Response) => {
    const order = await storage.createOrder(req.body);
    res.status(201).json(order);
  }));

  // Update order
  app.put("/api/orders/:id", asyncHandler(async (req: Request, res: Response) => {
    try {
      const order = await storage.updateOrder(req.params.id, req.body);
      res.json(order);
    } catch (error) {
      res.status(404).json({ error: "Order not found" });
    }
  }));

  // Delete order
  app.delete("/api/orders/:id", asyncHandler(async (req: Request, res: Response) => {
    const success = await storage.deleteOrder(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.status(204).send();
  }));

  // ========== VOICE PROCESSING ROUTES ==========

  // Process voice recording
  app.post("/api/voice/process", upload.single('audio'), asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ error: "No audio file provided" });
    }

    // Validate audio file type
    const allowedAudioTypes = ['audio/wav', 'audio/mp3', 'audio/m4a', 'audio/mpeg'];
    if (!allowedAudioTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ error: "Invalid audio file type. Supported: WAV, MP3, M4A" });
    }

    const { userId, language = "wolof" } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    try {
      // Step 1: Transcribe audio
      const transcription = await openaiService.transcribeAudio(
        req.file.buffer, 
        language as "wolof" | "french"
      );
      
      // Step 2: Extract order information
      const orderInfo = await openaiService.extractOrderFromText(
        transcription.text, 
        language as "wolof" | "french"
      );

      // Step 3: Save audio file to disk and create voice recording
      const audioUrl = await fileService.saveAudioFile(req.file.buffer, req.file.originalname);
      const voiceRecording = await storage.createVoiceRecording({
        userId,
        audioUrl,
        transcription: transcription.text,
        language,
        extractedData: orderInfo,
        processed: true
      });

      res.json({
        voiceRecording,
        transcription: transcription.text,
        extractedData: orderInfo,
        confidence: orderInfo.confidence
      });
    } catch (error) {
      console.error("Voice processing error:", error);
      res.status(500).json({ error: "Failed to process voice recording" });
    }
  }));

  // Get voice recordings for user
  app.get("/api/voice/user/:userId", asyncHandler(async (req: Request, res: Response) => {
    const recordings = await storage.getVoiceRecordingsByUser(req.params.userId);
    res.json(recordings);
  }));

  // Get voice recordings with optional filtering
  app.get("/api/voice/recordings", asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.query;
    
    if (userId) {
      const recordings = await storage.getVoiceRecordingsByUser(userId as string);
      res.json(recordings);
    } else {
      // Return empty array as we don't have a getAll method
      res.json([]);
    }
  }));

  // ========== IMAGE PROCESSING ROUTES ==========

  // Process image for measurements
  app.post("/api/image/measurements", upload.single('image'), asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    // Validate image file type
    const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedImageTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ error: "Invalid image file type. Supported: JPEG, PNG" });
    }

    const { userId, orderId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    try {
      // Convert buffer to base64
      const base64Image = req.file.buffer.toString('base64');
      
      // Extract measurements using AI
      const measurements = await openaiService.extractMeasurementsFromImage(base64Image);
      
      // Save image file to disk and create image record
      const imageUrl = await fileService.saveImageFile(req.file.buffer, req.file.originalname);
      const imageRecord = await storage.createImage({
        userId,
        orderId: orderId || null,
        imageUrl,
        imageType: "measurement",
        extractedMeasurements: measurements,
        processed: true
      });

      // If we have an order ID and decent confidence, create measurement record
      if (orderId && measurements.confidence > 0.5) {
        const measurementData = {
          orderId,
          extractionMethod: "photo",
          // Convert numbers to strings as expected by database schema
          chest: measurements.measurements.chest?.toString() || null,
          waist: measurements.measurements.waist?.toString() || null,
          hips: measurements.measurements.hips?.toString() || null,
          length: measurements.measurements.length?.toString() || null,
          shoulders: measurements.measurements.shoulders?.toString() || null,
        };
        await storage.createMeasurement(measurementData);
      }

      res.json({
        image: imageRecord,
        extractedMeasurements: measurements,
        confidence: measurements.confidence
      });
    } catch (error) {
      console.error("Image processing error:", error);
      res.status(500).json({ error: "Failed to process image" });
    }
  }));

  // ========== MEASUREMENT ROUTES ==========

  // Get measurements with optional filtering
  app.get("/api/measurements", asyncHandler(async (req: Request, res: Response) => {
    const { userId, orderId } = req.query;
    
    if (orderId) {
      const measurements = await storage.getMeasurementsByOrder(orderId as string);
      res.json(measurements);
    } else {
      // For now, return empty array as we don't have a user-based measurement query
      // TODO: Add getMeasurementsByUser method to storage
      res.json([]);
    }
  }));

  // Get measurements for order
  app.get("/api/measurements/order/:orderId", asyncHandler(async (req: Request, res: Response) => {
    const measurements = await storage.getMeasurementsByOrder(req.params.orderId);
    res.json(measurements);
  }));

  // Create measurement
  app.post("/api/measurements", validate(insertMeasurementSchema), asyncHandler(async (req: Request, res: Response) => {
    const measurement = await storage.createMeasurement(req.body);
    res.status(201).json(measurement);
  }));

  // Update measurement
  app.put("/api/measurements/:id", asyncHandler(async (req: Request, res: Response) => {
    try {
      const measurement = await storage.updateMeasurement(req.params.id, req.body);
      res.json(measurement);
    } catch (error) {
      res.status(404).json({ error: "Measurement not found" });
    }
  }));

  // ========== ORDER CREATION FROM VOICE ==========

  // Create order from voice processing result
  app.post("/api/orders/from-voice", asyncHandler(async (req: Request, res: Response) => {
    const { voiceRecordingId, clientId, tailorId } = req.body;
    
    if (!voiceRecordingId || !clientId) {
      return res.status(400).json({ error: "Voice recording ID and client ID are required" });
    }

    try {
      // Get voice recording
      const voiceRecording = await storage.getVoiceRecording(voiceRecordingId);
      if (!voiceRecording) {
        return res.status(404).json({ error: "Voice recording not found" });
      }

      const extractedData = voiceRecording.extractedData as any;
      if (!extractedData || extractedData.confidence < 0.3) {
        return res.status(400).json({ error: "Voice recording has insufficient order information" });
      }

      // Create order from extracted data
      const orderData = {
        clientId,
        tailorId: tailorId || null,
        customerName: extractedData.customerName || "Nom non spécifié",
        outfitType: extractedData.outfitType || "Vêtement non spécifié",
        fabric: extractedData.fabric || null,
        deliveryDate: extractedData.deliveryDate ? new Date(extractedData.deliveryDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Default: 1 week
        notes: extractedData.notes || null,
        status: "pending"
      };

      const order = await storage.createOrder(orderData);

      // Create measurements if available
      if (extractedData.measurements) {
        const measurementData = {
          orderId: order.id,
          extractionMethod: "voice",
          // Convert numbers to strings as expected by database schema
          chest: extractedData.measurements.chest?.toString() || null,
          waist: extractedData.measurements.waist?.toString() || null,
          hips: extractedData.measurements.hips?.toString() || null,
          length: extractedData.measurements.length?.toString() || null,
          shoulders: extractedData.measurements.shoulders?.toString() || null,
          sleeves: extractedData.measurements.sleeves?.toString() || null,
          neck: extractedData.measurements.neck?.toString() || null,
        };
        await storage.createMeasurement(measurementData);
      }

      // Update voice recording with order ID
      await storage.updateVoiceRecording(voiceRecordingId, {
        orderId: order.id
      });

      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order from voice:", error);
      res.status(500).json({ error: "Failed to create order from voice" });
    }
  }));

  // ========== MESSAGING ROUTES ==========

  // Generate message for order
  app.post("/api/messages/generate", asyncHandler(async (req: Request, res: Response) => {
    const { orderId, messageType, language = "wolof" } = req.body;
    
    if (!orderId || !messageType) {
      return res.status(400).json({ error: "Order ID and message type are required" });
    }

    try {
      const order = await storage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      const message = await openaiService.generateOrderMessage(
        order,
        messageType,
        language
      );

      res.json({ message });
    } catch (error) {
      console.error("Message generation error:", error);
      res.status(500).json({ error: "Failed to generate message" });
    }
  }));

  // Translate text
  app.post("/api/translate", asyncHandler(async (req: Request, res: Response) => {
    const { text, fromLang, toLang } = req.body;
    
    if (!text || !fromLang || !toLang) {
      return res.status(400).json({ error: "Text, fromLang, and toLang are required" });
    }

    try {
      const translatedText = await openaiService.translateText(text, fromLang, toLang);
      res.json({ translatedText });
    } catch (error) {
      console.error("Translation error:", error);
      res.status(500).json({ error: "Failed to translate text" });
    }
  }));

  // ========== OBJECT STORAGE ROUTES ==========

  // Get presigned download URL for private objects with authentication and ACL check
  app.get("/api/objects/signed-url", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const objectPath = req.query.path as string;
    
    if (!objectPath) {
      return res.status(400).json({ error: "Object path is required" });
    }

    console.log(`[PRESIGNED URL] User ${userId} requesting presigned URL for ${objectPath}`);
    const objectStorageService = new ObjectStorageService();
    
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      console.log(`[PRESIGNED URL] Object file found: ${objectFile.name}`);
      
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      console.log(`[PRESIGNED URL] Access check result: ${canAccess} for user ${userId}`);
      
      if (!canAccess) {
        console.log(`[PRESIGNED URL] Access denied for user ${userId} to ${objectPath}`);
        return res.status(403).json({ error: "Access denied" });
      }

      const signedUrl = await objectStorageService.getObjectEntityDownloadURL(objectPath, 3600); // 1 hour
      console.log(`[PRESIGNED URL] Generated presigned URL for user ${userId}`);
      res.json({ signedUrl });
    } catch (error) {
      console.error("Error generating presigned URL:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      return res.status(500).json({ error: "Failed to generate presigned URL" });
    }
  });

  // Legacy: Serve private objects with authentication and ACL check (kept for debugging)
  app.get("/objects/:objectPath(*)", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    console.log(`[OBJECT ACCESS] User ${userId} requesting direct access to ${req.path}`);
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      console.log(`[OBJECT ACCESS] Object file found: ${objectFile.name}`);
      
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      console.log(`[OBJECT ACCESS] Access check result: ${canAccess} for user ${userId}`);
      
      if (!canAccess) {
        console.log(`[OBJECT ACCESS] Access denied for user ${userId} to ${req.path}`);
        return res.sendStatus(401);
      }
      console.log(`[OBJECT ACCESS] Serving object to user ${userId}`);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Get upload URL for object entity
  app.post("/api/objects/upload", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Serve public objects (assets)
  app.get("/public-objects/:filePath(*)", async (req: Request, res: Response) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create voice recording with object storage
  app.post("/api/voice-recordings", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      
      // Validate request body using Zod schema
      const validationResult = insertVoiceRecordingSchema.extend({
        audioUrl: z.string().min(1, "audioUrl is required"),
        language: z.enum(["wolof", "french"]),
      }).safeParse({ ...req.body, userId });

      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid request data",
          details: validationResult.error.errors
        });
      }

      const { audioUrl, fileName, fileSize, mimeType, language, orderId } = validationResult.data;
      console.log(`[VOICE RECORDING] User ${userId} creating voice recording: ${audioUrl}`);

      // Set ACL policy for the uploaded audio file
      const objectStorageService = new ObjectStorageService();
      console.log(`[VOICE RECORDING] Setting ACL policy for user ${userId}, audioUrl: ${audioUrl}`);
      const normalizedPath = await objectStorageService.trySetObjectEntityAclPolicy(audioUrl, {
        owner: userId,
        visibility: "private", // Voice recordings are private
      });
      console.log(`[VOICE RECORDING] ACL policy set, normalized path: ${normalizedPath}`);

      // Create voice recording record (initially unprocessed)
      const voiceRecording = await storage.createVoiceRecording({
        userId,
        orderId,
        audioUrl: normalizedPath,
        fileName,
        fileSize,
        mimeType,
        language,
        processed: false
      });

      // Queue AI processing job
      const job = jobQueue.addJob(
        JobType.VOICE_TRANSCRIPTION,
        {
          voiceRecordingId: voiceRecording.id,
          objectPath: normalizedPath,
          language,
          orderId
        },
        userId
      );

      console.log(`[VOICE RECORDING] Voice recording created with ID: ${voiceRecording.id}, AI job queued: ${job.id}`);
      res.status(201).json({
        voiceRecording,
        jobId: job.id,
        status: 'queued'
      });
    } catch (error) {
      console.error("Error creating voice recording:", error);
      res.status(500).json({ error: "Failed to create voice recording" });
    }
  });

  // Create image with object storage
  app.post("/api/images", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      
      // Validate request body using Zod schema
      const validationResult = insertImageSchema.extend({
        imageUrl: z.string().min(1, "imageUrl is required"),
        imageType: z.enum(["measurement", "reference", "fabric"]),
      }).safeParse({ ...req.body, userId });

      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid request data",
          details: validationResult.error.errors
        });
      }

      const { imageUrl, fileName, fileSize, mimeType, imageType, orderId } = validationResult.data;
      console.log(`[IMAGE UPLOAD] User ${userId} uploading image: ${imageUrl}`);

      // Set ACL policy for the uploaded image file
      const objectStorageService = new ObjectStorageService();
      console.log(`[IMAGE UPLOAD] Setting ACL policy for user ${userId}, imageUrl: ${imageUrl}`);
      const normalizedPath = await objectStorageService.trySetObjectEntityAclPolicy(imageUrl, {
        owner: userId,
        visibility: "private", // Images are private
      });
      console.log(`[IMAGE UPLOAD] ACL policy set, normalized path: ${normalizedPath}`);

      // Create image record (initially unprocessed)
      const image = await storage.createImage({
        userId,
        orderId,
        imageUrl: normalizedPath,
        fileName,
        fileSize,
        mimeType,
        imageType,
        processed: false
      });

      // Queue AI processing job for measurement extraction
      const job = jobQueue.addJob(
        JobType.IMAGE_MEASUREMENT_EXTRACTION,
        {
          imageId: image.id,
          objectPath: normalizedPath,
          orderId
        },
        userId
      );

      console.log(`[IMAGE UPLOAD] Image record created with ID: ${image.id}, AI job queued: ${job.id}`);
      res.status(201).json({
        image,
        jobId: job.id,
        status: 'queued'
      });
    } catch (error) {
      console.error("Error creating image:", error);
      res.status(500).json({ error: "Failed to create image" });
    }
  });

  // ========== JOB QUEUE ROUTES ==========

  // Get job status
  app.get("/api/jobs/:jobId", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const { jobId } = req.params;
    const userId = req.user!.id;
    
    const job = jobQueue.getJob(jobId);
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }
    
    // Only allow users to see their own jobs
    if (job.userId !== userId) {
      return res.status(403).json({ error: "Access denied" });
    }
    
    res.json(job);
  });

  // Get all jobs for current user
  app.get("/api/jobs", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const jobs = jobQueue.getUserJobs(userId);
    res.json({ jobs });
  });

  // ========== STATISTICS ROUTES ==========

  // Get tailor dashboard stats
  app.get("/api/stats/tailor/:tailorId", asyncHandler(async (req: Request, res: Response) => {
    const orders = await storage.getOrdersByTailor(req.params.tailorId);
    
    const stats = {
      totalOrders: orders.length,
      urgentOrders: orders.filter(o => o.status === "urgent").length,
      inProgress: orders.filter(o => o.status === "inProgress" || o.status === "sewing" || o.status === "cutting").length,
      completed: orders.filter(o => o.status === "completed").length,
      pending: orders.filter(o => o.status === "pending").length,
      recentOrders: orders
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5)
    };
    
    res.json(stats);
  }));

  // Global error handler
  app.use((error: any, req: Request, res: Response, next: Function) => {
    console.error("API Error:", error);
    res.status(500).json({ 
      error: "Internal server error", 
      message: process.env.NODE_ENV === "development" ? error.message : undefined 
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}
