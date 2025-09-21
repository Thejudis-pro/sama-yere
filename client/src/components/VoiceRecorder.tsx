import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Upload, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AIProcessingStatus } from "./AIProcessingStatus";
import { VoiceRecordingResult } from "@/types/upload";

interface VoiceRecorderProps {
  orderId?: string;
  language?: "wolof" | "french";
  onRecordingComplete?: (result: VoiceRecordingResult) => void;
}

export function VoiceRecorder({ 
  orderId, 
  language = "wolof", 
  onRecordingComplete 
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingJobId, setProcessingJobId] = useState<string | null>(null);
  const [createdRecording, setCreatedRecording] = useState<any>(null);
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

  const handleSaveRecording = async () => {
    if (!audioBlob) return;
    
    setIsProcessing(true);
    try {
      // Get presigned upload URL
      const uploadResponse = await apiRequest("POST", "/api/objects/upload");
      const uploadData = await uploadResponse.json();
      
      // Upload audio blob directly to presigned URL
      const uploadResult = await fetch(uploadData.uploadURL, {
        method: "PUT",
        body: audioBlob,
        headers: {
          'Content-Type': 'audio/wav',
        },
      });

      if (!uploadResult.ok) {
        throw new Error(`Upload failed: ${uploadResult.status}`);
      }

      // Create voice recording record
      const recordResponse = await apiRequest("POST", "/api/voice-recordings", {
        audioUrl: uploadData.uploadURL,
        fileName: `voice_recording_${Date.now()}.wav`,
        fileSize: audioBlob.size,
        mimeType: "audio/wav",
        language,
        orderId
      });
      const recordResult = await recordResponse.json();

      // Store the created recording for consistent callbacks
      setCreatedRecording(recordResult.recording);

      // Show AI processing status
      setProcessingJobId(recordResult.jobId);
      setAudioBlob(null);

      toast({
        title: "Succès",
        description: "Enregistrement vocal sauvegardé et traitement IA démarré"
      });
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
  };

  // Check if any processing is happening (upload or AI)
  const isAnyProcessing = isProcessing || !!processingJobId;

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="w-5 h-5" />
          Enregistrement vocal
          {processingJobId && (
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col items-center gap-4">
          {!audioBlob ? (
            <Button
              size="lg"
              variant={isRecording ? "destructive" : "default"}
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isAnyProcessing}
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
                  {isAnyProcessing ? "Traitement en cours..." : "Commencer l'enregistrement"}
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
                  disabled={isAnyProcessing}
                  className="flex-1"
                  data-testid="button-discard-recording"
                >
                  Refaire
                </Button>
                
                <Button
                  onClick={handleSaveRecording}
                  disabled={isAnyProcessing}
                  className="flex-1"
                  data-testid="button-save-recording"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sauvegarde...
                    </>
                  ) : processingJobId ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analyse IA...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Sauvegarder
                    </>
                  )}
                </Button>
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

        {/* AI Processing Status */}
        {processingJobId && (
          <AIProcessingStatus
            jobId={processingJobId}
            jobType="voice_transcription"
            onComplete={(aiResult) => {
              // Provide consistent callback payload with recording and AI result
              onRecordingComplete?.({
                recording: createdRecording,
                aiResult
              });
              setProcessingJobId(null);
              setCreatedRecording(null);
            }}
            onError={() => {
              setProcessingJobId(null);
              setCreatedRecording(null);
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}