import { usePresignedUrl } from '@/hooks/usePresignedUrl';
import { Loader2, AlertCircle, Image as ImageIcon, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MediaDisplayProps {
  objectPath?: string;
  mediaType: 'image' | 'audio';
  className?: string;
  alt?: string;
  controls?: boolean;
  fallback?: React.ReactNode;
}

export function MediaDisplay({
  objectPath,
  mediaType,
  className,
  alt,
  controls = true,
  fallback
}: MediaDisplayProps) {
  const { signedUrl, isLoading, error } = usePresignedUrl({
    objectPath,
    enabled: !!objectPath
  });

  if (!objectPath) {
    return fallback || null;
  }

  if (isLoading) {
    return (
      <div className={cn(
        "flex items-center justify-center p-4 bg-muted rounded-md",
        className
      )}>
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !signedUrl) {
    return (
      <div className={cn(
        "flex items-center justify-center p-4 bg-muted rounded-md text-muted-foreground",
        className
      )}>
        <AlertCircle className="w-4 h-4 mr-2" />
        <span className="text-sm">
          {error || 'Impossible de charger le fichier'}
        </span>
      </div>
    );
  }

  if (mediaType === 'image') {
    return (
      <img
        src={signedUrl}
        alt={alt || 'Image'}
        className={cn("rounded-md object-cover", className)}
        onError={(e) => {
          console.error('Error loading image:', e);
        }}
      />
    );
  }

  if (mediaType === 'audio') {
    return (
      <div className={cn("w-full", className)}>
        <audio
          src={signedUrl}
          controls={controls}
          className="w-full"
          onError={(e) => {
            console.error('Error loading audio:', e);
          }}
        >
          Votre navigateur ne supporte pas l'audio HTML5.
        </audio>
      </div>
    );
  }

  return fallback || null;
}

// Convenience components
export function ImageDisplay(props: Omit<MediaDisplayProps, 'mediaType'>) {
  return <MediaDisplay {...props} mediaType="image" />;
}

export function AudioDisplay(props: Omit<MediaDisplayProps, 'mediaType'>) {
  return <MediaDisplay {...props} mediaType="audio" />;
}

export default MediaDisplay;