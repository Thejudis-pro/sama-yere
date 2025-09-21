import { useState, useEffect, useRef } from 'react';
import { apiRequest } from '@/lib/queryClient';

export interface Job {
  id: string;
  type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';
  data: any;
  result?: any;
  error?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

interface UseJobStatusOptions {
  jobId?: string;
  enabled?: boolean;
  pollInterval?: number;
  onComplete?: (result: any) => void;
  onError?: (error: string) => void;
}

export function useJobStatus({
  jobId,
  enabled = true,
  pollInterval = 2000, // Poll every 2 seconds
  onComplete,
  onError
}: UseJobStatusOptions) {
  const [job, setJob] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const callbacksRef = useRef({ onComplete, onError });
  const callbacksFiredRef = useRef(false);

  // Update callbacks ref when they change
  callbacksRef.current = { onComplete, onError };

  useEffect(() => {
    if (!jobId || !enabled) {
      setJob(null);
      setError(null);
      callbacksFiredRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Reset callback fired flag for new job
    callbacksFiredRef.current = false;

    const fetchJobStatus = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        const response = await apiRequest('GET', `/api/jobs/${jobId}`);
        const jobData = await response.json();
        
        if (response.ok) {
          setJob(prevJob => {
            const isNowFinal = ['completed', 'failed'].includes(jobData.status);
            
            // Fire callbacks on reaching final state (only once)
            if (isNowFinal && !callbacksFiredRef.current) {
              callbacksFiredRef.current = true;
              if (jobData.status === 'completed') {
                callbacksRef.current.onComplete?.(jobData.result);
              } else if (jobData.status === 'failed') {
                callbacksRef.current.onError?.(jobData.error || 'Job failed');
              }
            }
            
            return jobData;
          });
        } else {
          setError(jobData.error || 'Failed to fetch job status');
        }
      } catch (err) {
        setError('Failed to fetch job status');
        console.error('Error fetching job status:', err);
      } finally {
        setIsLoading(false);
      }
    };

    // Initial fetch
    fetchJobStatus();

    // Set up polling - continue until job reaches final state
    intervalRef.current = setInterval(fetchJobStatus, pollInterval);

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [jobId, enabled, pollInterval]);

  // Stop polling when job reaches final state
  useEffect(() => {
    if (job?.status && ['completed', 'failed'].includes(job.status)) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [job?.status]);

  return {
    job,
    isLoading,
    error,
    isPending: job?.status === 'pending',
    isProcessing: job?.status === 'processing',
    isRetrying: job?.status === 'retrying',
    isCompleted: job?.status === 'completed',
    isFailed: job?.status === 'failed',
    progress: job ? Math.round((job.attempts / job.maxAttempts) * 100) : 0
  };
}

export default useJobStatus;