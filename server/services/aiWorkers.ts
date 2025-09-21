import { Job, JobType, VoiceTranscriptionJobData, ImageMeasurementJobData } from './jobQueue';
import { OpenAIService } from './openai';
import { ObjectStorageService } from '../objectStorage';
import { storage } from '../storage';

const openaiService = new OpenAIService();
const objectStorageService = new ObjectStorageService();

// Voice transcription worker
export async function processVoiceTranscription(job: Job): Promise<any> {
  console.log(`[AI WORKER] Processing voice transcription job ${job.id}`);
  
  // Validate job data
  const validationResult = VoiceTranscriptionJobData.safeParse(job.data);
  if (!validationResult.success) {
    throw new Error(`Invalid job data: ${validationResult.error.message}`);
  }
  
  const { voiceRecordingId, objectPath, language, orderId } = validationResult.data;
  
  try {
    // Get the voice recording record
    const voiceRecording = await storage.getVoiceRecording(voiceRecordingId);
    if (!voiceRecording) {
      throw new Error(`Voice recording not found: ${voiceRecordingId}`);
    }

    // Download the audio file from object storage
    console.log(`[AI WORKER] Downloading audio file from: ${objectPath}`);
    const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
    
    // Get file contents as buffer
    const downloadStream = objectFile.createReadStream();
    const chunks: Buffer[] = [];
    
    await new Promise((resolve, reject) => {
      downloadStream.on('data', (chunk) => chunks.push(chunk));
      downloadStream.on('end', () => resolve(void 0));
      downloadStream.on('error', reject);
    });
    
    const audioBuffer = Buffer.concat(chunks);
    console.log(`[AI WORKER] Downloaded ${audioBuffer.length} bytes of audio data`);

    // Transcribe audio using OpenAI Whisper
    console.log(`[AI WORKER] Transcribing audio in ${language}`);
    const transcription = await openaiService.transcribeAudio(audioBuffer, language);
    
    // Extract order information from transcription
    console.log(`[AI WORKER] Extracting order info from transcription`);
    const orderInfo = await openaiService.extractOrderFromText(transcription.text, language);
    
    // Update voice recording with results
    await storage.updateVoiceRecording(voiceRecordingId, {
      transcription: transcription.text,
      extractedData: orderInfo,
      processed: true
    });

    console.log(`[AI WORKER] Voice transcription completed for job ${job.id}`);
    
    return {
      transcription: transcription.text,
      extractedData: orderInfo,
      confidence: orderInfo.confidence,
      duration: transcription.duration
    };
    
  } catch (error) {
    console.error(`[AI WORKER] Voice transcription failed for job ${job.id}:`, error);
    
    // Mark voice recording as failed
    await storage.updateVoiceRecording(voiceRecordingId, {
      processed: false,
      extractedData: { error: error instanceof Error ? error.message : 'Processing failed' }
    });
    
    throw error;
  }
}

// Image measurement extraction worker
export async function processImageMeasurement(job: Job): Promise<any> {
  console.log(`[AI WORKER] Processing image measurement job ${job.id}`);
  
  // Validate job data
  const validationResult = ImageMeasurementJobData.safeParse(job.data);
  if (!validationResult.success) {
    throw new Error(`Invalid job data: ${validationResult.error.message}`);
  }
  
  const { imageId, objectPath, orderId } = validationResult.data;
  
  try {
    // Get the image record
    const image = await storage.getImage(imageId);
    if (!image) {
      throw new Error(`Image not found: ${imageId}`);
    }

    // Download the image file from object storage
    console.log(`[AI WORKER] Downloading image file from: ${objectPath}`);
    const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
    
    // Get file contents as buffer
    const downloadStream = objectFile.createReadStream();
    const chunks: Buffer[] = [];
    
    await new Promise((resolve, reject) => {
      downloadStream.on('data', (chunk) => chunks.push(chunk));
      downloadStream.on('end', () => resolve(void 0));
      downloadStream.on('error', reject);
    });
    
    const imageBuffer = Buffer.concat(chunks);
    console.log(`[AI WORKER] Downloaded ${imageBuffer.length} bytes of image data`);

    // Extract measurements from image using OpenAI Vision
    console.log(`[AI WORKER] Extracting measurements from image`);
    const imageBase64 = imageBuffer.toString('base64');
    const measurements = await openaiService.extractMeasurementsFromImage(imageBase64);
    
    // Update image record with results
    await storage.updateImage(imageId, {
      extractedMeasurements: measurements,
      processed: true
    });

    // If we have an order and good confidence, create measurement record
    if (orderId && measurements.confidence > 0.5) {
      const measurementData = {
        orderId,
        extractionMethod: "photo" as const,
        chest: measurements.measurements.chest?.toString() || null,
        waist: measurements.measurements.waist?.toString() || null,
        hips: measurements.measurements.hips?.toString() || null,
        length: measurements.measurements.length?.toString() || null,
        shoulders: measurements.measurements.shoulders?.toString() || null,
      };
      
      await storage.createMeasurement(measurementData);
      console.log(`[AI WORKER] Created measurement record for order ${orderId}`);
    }

    console.log(`[AI WORKER] Image measurement extraction completed for job ${job.id}`);
    
    return {
      extractedMeasurements: measurements,
      confidence: measurements.confidence
    };
    
  } catch (error) {
    console.error(`[AI WORKER] Image measurement failed for job ${job.id}:`, error);
    
    // Mark image as failed
    await storage.updateImage(imageId, {
      processed: false,
      extractedMeasurements: { error: error instanceof Error ? error.message : 'Processing failed' }
    });
    
    throw error;
  }
}