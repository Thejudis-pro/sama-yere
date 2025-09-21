import { EventEmitter } from 'events';
import { z } from 'zod';

// Job types supported by the queue
export enum JobType {
  VOICE_TRANSCRIPTION = 'voice_transcription',
  IMAGE_MEASUREMENT_EXTRACTION = 'image_measurement_extraction',
}

// Job status tracking
export enum JobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing', 
  COMPLETED = 'completed',
  FAILED = 'failed',
  RETRYING = 'retrying',
}

// Base job interface
export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  data: any;
  result?: any;
  error?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

// Voice transcription job data
export const VoiceTranscriptionJobData = z.object({
  voiceRecordingId: z.string(),
  objectPath: z.string(),
  language: z.enum(['wolof', 'french']),
  orderId: z.string().optional(),
});

// Image measurement extraction job data  
export const ImageMeasurementJobData = z.object({
  imageId: z.string(),
  objectPath: z.string(),
  orderId: z.string().optional(),
});

type VoiceTranscriptionJob = z.infer<typeof VoiceTranscriptionJobData>;
type ImageMeasurementJob = z.infer<typeof ImageMeasurementJobData>;

export class JobQueue extends EventEmitter {
  private jobs = new Map<string, Job>();
  private processing = new Set<string>();
  private workers = new Map<JobType, (job: Job) => Promise<any>>();

  constructor() {
    super();
    this.startProcessor();
  }

  // Add a job to the queue
  addJob(
    type: JobType,
    data: any,
    userId: string,
    maxAttempts: number = 3
  ): Job {
    const job: Job = {
      id: crypto.randomUUID(),
      type,
      status: JobStatus.PENDING,
      data,
      attempts: 0,
      maxAttempts,
      createdAt: new Date(),
      updatedAt: new Date(),
      userId,
    };

    this.jobs.set(job.id, job);
    console.log(`[JOB QUEUE] Added job ${job.id} of type ${type} for user ${userId}`);
    
    // Emit event for UI updates
    this.emit('job:added', job);
    
    return job;
  }

  // Register a worker function for a job type
  registerWorker(type: JobType, worker: (job: Job) => Promise<any>) {
    this.workers.set(type, worker);
    console.log(`[JOB QUEUE] Registered worker for job type: ${type}`);
  }

  // Get job status
  getJob(jobId: string): Job | undefined {
    return this.jobs.get(jobId);
  }

  // Get all jobs for a user
  getUserJobs(userId: string): Job[] {
    return Array.from(this.jobs.values())
      .filter(job => job.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // Update job status
  private updateJob(jobId: string, updates: Partial<Job>) {
    const job = this.jobs.get(jobId);
    if (!job) return;

    Object.assign(job, updates, { updatedAt: new Date() });
    console.log(`[JOB QUEUE] Updated job ${jobId}: ${job.status}`);
    
    // Emit event for UI updates
    this.emit('job:updated', job);
  }

  // Process jobs continuously
  private async startProcessor() {
    setInterval(async () => {
      await this.processNextJob();
    }, 1000); // Check for jobs every second
  }

  // Process the next available job
  private async processNextJob() {
    // Find next pending job
    const pendingJob = Array.from(this.jobs.values())
      .find(job => 
        job.status === JobStatus.PENDING && 
        !this.processing.has(job.id)
      );

    if (!pendingJob) return;

    // Get worker for this job type
    const worker = this.workers.get(pendingJob.type);
    if (!worker) {
      console.error(`[JOB QUEUE] No worker registered for job type: ${pendingJob.type}`);
      return;
    }

    // Mark as processing
    this.processing.add(pendingJob.id);
    this.updateJob(pendingJob.id, { 
      status: JobStatus.PROCESSING,
      attempts: pendingJob.attempts + 1
    });

    try {
      console.log(`[JOB QUEUE] Processing job ${pendingJob.id} (attempt ${pendingJob.attempts + 1})`);
      
      // Execute the worker
      const result = await worker(pendingJob);
      
      // Mark as completed
      this.updateJob(pendingJob.id, {
        status: JobStatus.COMPLETED,
        result
      });
      
      console.log(`[JOB QUEUE] Completed job ${pendingJob.id}`);
      
    } catch (error) {
      console.error(`[JOB QUEUE] Error processing job ${pendingJob.id}:`, error);
      
      const job = this.jobs.get(pendingJob.id)!;
      
      if (job.attempts >= job.maxAttempts) {
        // Max attempts reached, mark as failed
        this.updateJob(pendingJob.id, {
          status: JobStatus.FAILED,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      } else {
        // Retry the job
        this.updateJob(pendingJob.id, {
          status: JobStatus.RETRYING
        });
        
        // Schedule retry after delay
        setTimeout(() => {
          this.updateJob(pendingJob.id, { status: JobStatus.PENDING });
        }, 5000 * job.attempts); // Exponential backoff
      }
    } finally {
      this.processing.delete(pendingJob.id);
    }
  }

  // Clean up old completed jobs (keep last 100)
  cleanup() {
    const allJobs = Array.from(this.jobs.values())
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    
    if (allJobs.length > 100) {
      const toDelete = allJobs.slice(100);
      toDelete.forEach(job => {
        if (job.status === JobStatus.COMPLETED || job.status === JobStatus.FAILED) {
          this.jobs.delete(job.id);
        }
      });
    }
  }
}

// Singleton instance
export const jobQueue = new JobQueue();

// Auto-cleanup every 10 minutes
setInterval(() => {
  jobQueue.cleanup();
}, 10 * 60 * 1000);