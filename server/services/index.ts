// Initialize job queue and workers
import { jobQueue, JobType } from './jobQueue';
import { processVoiceTranscription, processImageMeasurement } from './aiWorkers';

// Register AI workers with the job queue
export function initializeJobQueue() {
  console.log('[JOB QUEUE] Initializing job queue and AI workers...');
  
  // Register voice transcription worker
  jobQueue.registerWorker(JobType.VOICE_TRANSCRIPTION, processVoiceTranscription);
  
  // Register image measurement extraction worker
  jobQueue.registerWorker(JobType.IMAGE_MEASUREMENT_EXTRACTION, processImageMeasurement);
  
  console.log('[JOB QUEUE] Job queue initialization complete');
}

// Export job queue for use in routes
export { jobQueue, JobType };
export * from './jobQueue';
export * from './aiWorkers';