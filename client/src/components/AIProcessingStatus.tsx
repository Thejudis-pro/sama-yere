import { useJobStatus } from '@/hooks/useJobStatus';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { 
  Loader2, 
  CheckCircle, 
  XCircle, 
  RotateCcw, 
  Clock,
  Mic,
  Camera,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface AIProcessingStatusProps {
  jobId?: string;
  jobType?: 'voice_transcription' | 'image_measurement_extraction';
  title?: string;
  onComplete?: (result: any) => void;
  onError?: (error: string) => void;
  className?: string;
}

export function AIProcessingStatus({
  jobId,
  jobType,
  title,
  onComplete,
  onError,
  className
}: AIProcessingStatusProps) {
  const { toast } = useToast();
  
  const { 
    job, 
    isLoading, 
    error, 
    isPending, 
    isProcessing, 
    isRetrying, 
    isCompleted, 
    isFailed,
    progress 
  } = useJobStatus({
    jobId,
    enabled: !!jobId,
    onComplete: (result) => {
      toast({
        title: "Traitement terminé",
        description: jobType === 'voice_transcription' ? 
          "Votre enregistrement vocal a été transcrit avec succès" :
          "L'analyse des mesures a été terminée",
      });
      onComplete?.(result);
    },
    onError: (error) => {
      toast({
        title: "Erreur de traitement",
        description: error,
        variant: "destructive"
      });
      onError?.(error);
    }
  });

  if (!jobId) {
    return null;
  }

  const getStatusIcon = () => {
    if (isPending) return <Clock className="w-4 h-4" />;
    if (isProcessing || isRetrying) return <Loader2 className="w-4 h-4 animate-spin" />;
    if (isCompleted) return <CheckCircle className="w-4 h-4" />;
    if (isFailed) return <XCircle className="w-4 h-4" />;
    return <Clock className="w-4 h-4" />;
  };

  const getStatusColor = () => {
    if (isPending) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    if (isProcessing || isRetrying) return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    if (isCompleted) return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    if (isFailed) return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  };

  const getStatusText = () => {
    if (isPending) return "En attente";
    if (isProcessing) return "Traitement en cours";
    if (isRetrying) return "Nouvelle tentative";
    if (isCompleted) return "Terminé";
    if (isFailed) return "Échec";
    return "Inconnu";
  };

  const getTypeIcon = () => {
    if (jobType === 'voice_transcription') return <Mic className="w-4 h-4" />;
    if (jobType === 'image_measurement_extraction') return <Camera className="w-4 h-4" />;
    return null;
  };

  const getProgressValue = () => {
    if (isCompleted) return 100;
    if (isFailed) return 100;
    if (isProcessing || isRetrying) return 75;
    if (isPending) return 25;
    return 0;
  };

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          {getTypeIcon()}
          {title || (jobType === 'voice_transcription' ? 'Transcription vocale' : 'Analyse des mesures')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge className={cn("flex items-center gap-1", getStatusColor())}>
            {getStatusIcon()}
            {getStatusText()}
          </Badge>
          
          {job && (
            <span className="text-xs text-muted-foreground">
              Tentative {job.attempts}/{job.maxAttempts}
            </span>
          )}
        </div>

        <Progress value={getProgressValue()} className="w-full" />

        {(isProcessing || isRetrying) && (
          <p className="text-sm text-muted-foreground">
            {jobType === 'voice_transcription' ? 
              "Transcription et analyse en cours..." :
              "Extraction des mesures en cours..."
            }
          </p>
        )}

        {isCompleted && job?.result && (
          <div className="space-y-2">
            <div className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
              <CheckCircle className="w-4 h-4" />
              Traitement réussi
            </div>
            
            {jobType === 'voice_transcription' && job.result.transcription && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm font-medium mb-1">Transcription:</p>
                <p className="text-sm">{job.result.transcription}</p>
                {job.result.confidence && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Confiance: {Math.round(job.result.confidence * 100)}%
                  </p>
                )}
              </div>
            )}
            
            {jobType === 'image_measurement_extraction' && job.result.extractedMeasurements && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm font-medium mb-2">Mesures extraites:</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {Object.entries(job.result.extractedMeasurements.measurements || {}).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="capitalize">{key}:</span>
                      <span>{typeof value === 'number' ? value : String(value)}cm</span>
                    </div>
                  ))}
                </div>
                {job.result.extractedMeasurements.confidence && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Confiance: {Math.round(job.result.extractedMeasurements.confidence * 100)}%
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {isFailed && (
          <div className="space-y-2">
            <div className="flex items-center gap-1 text-sm text-red-600 dark:text-red-400">
              <AlertTriangle className="w-4 h-4" />
              Échec du traitement
            </div>
            {job?.error && (
              <p className="text-sm text-muted-foreground">{job.error}</p>
            )}
          </div>
        )}

        {error && (
          <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AIProcessingStatus;