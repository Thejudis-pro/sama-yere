import { useState, useEffect } from 'react';
import { apiRequest } from '@/lib/queryClient';

interface UsePresignedUrlOptions {
  objectPath?: string;
  enabled?: boolean;
}

export function usePresignedUrl({ objectPath, enabled = true }: UsePresignedUrlOptions) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!objectPath || !enabled) {
      setSignedUrl(null);
      return;
    }

    const fetchPresignedUrl = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await apiRequest('GET', `/api/objects/signed-url?path=${encodeURIComponent(objectPath)}`);
        const data = await response.json();
        
        if (response.ok) {
          setSignedUrl(data.signedUrl);
        } else {
          setError(data.error || 'Failed to get presigned URL');
        }
      } catch (err) {
        setError('Failed to get presigned URL');
        console.error('Error fetching presigned URL:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPresignedUrl();
  }, [objectPath, enabled]);

  return { signedUrl, isLoading, error };
}

export default usePresignedUrl;