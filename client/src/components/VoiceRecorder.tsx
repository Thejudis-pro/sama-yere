import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Upload, Loader2 } from "lucide-react";
import { ObjectUploader } from "./ObjectUploader";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VoiceRecorderProps {
  orderId?: string;
  language?: "wolof" | "french";
  onRecordingComplete?: (recording: any) => void;
}

export function VoiceRecorder({ 
  orderId, 
  language = "wolof", 
  onRecordingComplete 
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const { toast } = useToast();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/wav' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'accéder au microphone",
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload");
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL
    };
  };

  const handleUploadComplete = async (result: any) => {
    if (result.successful && result.successful.length > 0) {
      setIsProcessing(true);
      try {
        const uploadedFile = result.successful[0];
        const uploadURL = uploadedFile.uploadURL;
        
        // Create voice recording record
        const response = await apiRequest("POST", "/api/voice-recordings", {
          audioUrl: uploadURL,
          fileName: uploadedFile.name || "voice_recording.wav",
          fileSize: uploadedFile.size || audioBlob?.size,
          mimeType: "audio/wav",
          language,
          orderId
        });
        const voiceRecording = await response.json();

        toast({
          title: "Succès",
          description: "Enregistrement vocal sauvegardé"
        });

        onRecordingComplete?.(voiceRecording);
        setAudioBlob(null);
      } catch (error) {
        console.error('Error saving voice recording:', error);
        toast({
          title: "Erreur",
          description: "Impossible de sauvegarder l'enregistrement",
          variant: "destructive"
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="w-5 h-5" />
          Enregistrement vocal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col items-center gap-4">
          {!audioBlob ? (
            <Button
              size="lg"
              variant={isRecording ? "destructive" : "default"}
              onClick={isRecording ? stopRecording : startRecording}
              className="w-full"
              data-testid={isRecording ? "button-stop-recording" : "button-start-recording"}
            >
              {isRecording ? (
                <>
                  <MicOff className="w-4 h-4 mr-2" />
                  Arrêter l'enregistrement
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 mr-2" />
                  Commencer l'enregistrement
                </>
              )}
            </Button>
          ) : (
            <div className="w-full space-y-4">
              <audio
                controls
                src={URL.createObjectURL(audioBlob)}
                className="w-full"
                data-testid="audio-preview"
              />
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setAudioBlob(null)}
                  className="flex-1"
                  data-testid="button-discard-recording"
                >
                  Refaire
                </Button>
                
                <ObjectUploader
                  maxNumberOfFiles={1}
                  maxFileSize={50 * 1024 * 1024} // 50MB for audio
                  onGetUploadParameters={handleGetUploadParameters}
                  onComplete={handleUploadComplete}
                  buttonClassName="flex-1"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sauvegarde...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Sauvegarder
                    </>
                  )}
                </ObjectUploader>
              </div>
            </div>
          )}
        </div>

        {isRecording && (
          <div className="text-center">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Enregistrement en cours...
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}