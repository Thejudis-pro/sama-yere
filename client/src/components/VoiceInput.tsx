import { useState, useRef } from "react";
import { Mic, MicOff, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface VoiceInputProps {
  onRecordingComplete?: (audioBlob: Blob) => void;
  isRecording?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  label?: string;
}

export default function VoiceInput({ 
  onRecordingComplete, 
  isRecording: externalIsRecording,
  className,
  size = "lg",
  disabled = false,
  label = "Enregistrer un message vocal"
}: VoiceInputProps) {
  const [internalIsRecording, setInternalIsRecording] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const isRecording = externalIsRecording ?? internalIsRecording;

  const sizeClasses = {
    sm: "h-12 w-12",
    md: "h-16 w-16", 
    lg: "h-20 w-20"
  };

  const iconSizes = {
    sm: 20,
    md: 24,
    lg: 28
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasPermission(true);
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/wav' });
        onRecordingComplete?.(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setInternalIsRecording(true);
      console.log('Voice recording started');
    } catch (error) {
      console.error('Error accessing microphone:', error);
      setHasPermission(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setInternalIsRecording(false);
      console.log('Voice recording stopped');
    }
  };

  const handleClick = () => {
    if (disabled) return;
    
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <Button
        onClick={handleClick}
        disabled={disabled || hasPermission === false}
        variant={isRecording ? "destructive" : "default"}
        size="icon"
        className={cn(
          sizeClasses[size],
          "rounded-full transition-all duration-200",
          isRecording && "animate-pulse bg-status-urgent hover:bg-status-urgent/80",
          !isRecording && "bg-primary hover:bg-primary/90",
          className
        )}
        data-testid="button-voice-input"
      >
        {isRecording ? (
          <Square size={iconSizes[size]} className="text-destructive-foreground" />
        ) : hasPermission === false ? (
          <MicOff size={iconSizes[size]} className="text-muted-foreground" />
        ) : (
          <Mic size={iconSizes[size]} className="text-primary-foreground" />
        )}
      </Button>
      
      {label && (
        <p className={cn(
          "text-center text-muted-foreground font-medium",
          size === "sm" && "text-sm",
          size === "md" && "text-base", 
          size === "lg" && "text-lg"
        )}>
          {label}
        </p>
      )}
      
      {hasPermission === false && (
        <p className="text-sm text-destructive text-center max-w-xs">
          Veuillez autoriser l'accès au microphone pour enregistrer votre message
        </p>
      )}
    </div>
  );
}