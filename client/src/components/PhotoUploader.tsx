import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, Upload, Loader2, Image as ImageIcon } from "lucide-react";
import { ObjectUploader } from "./ObjectUploader";
import { AIProcessingStatus } from "./AIProcessingStatus";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PhotoUploadResult } from "@/types/upload";

interface PhotoUploaderProps {
  orderId?: string;
  imageType: "measurement" | "fabric" | "reference";
  onPhotoUploaded?: (result: PhotoUploadResult) => void;
  title?: string;
}

export function PhotoUploader({ 
  orderId, 
  imageType, 
  onPhotoUploaded,
  title = "Télécharger une photo"
}: PhotoUploaderProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingJobId, setProcessingJobId] = useState<string | null>(null);
  const [createdImage, setCreatedImage] = useState<any>(null);
  const { toast } = useToast();

  // Check if any processing is happening (upload or AI)
  const isAnyProcessing = isProcessing || !!processingJobId;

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
        
        // Create image record
        const response = await apiRequest("POST", "/api/images", {
          imageUrl: uploadURL,
          fileName: uploadedFile.name || "photo.jpg",
          fileSize: uploadedFile.size,
          mimeType: uploadedFile.type || "image/jpeg",
          imageType,
          orderId
        });
        const imageResult = await response.json();

        // Store the created image for consistent callbacks
        setCreatedImage(imageResult.image);

        // Show AI processing status if measurements extraction is enabled
        if (imageType === 'measurement' && imageResult.jobId) {
          setProcessingJobId(imageResult.jobId);
          toast({
            title: "Succès", 
            description: "Photo téléchargée et analyse des mesures démarrée"
          });
        } else {
          toast({
            title: "Succès",
            description: "Photo téléchargée avec succès"
          });
          // Provide consistent callback payload with image and null AI result
          onPhotoUploaded?.({
            image: imageResult.image,
            aiResult: null
          });
        }
      } catch (error) {
        console.error('Error saving image:', error);
        toast({
          title: "Erreur",
          description: "Impossible de sauvegarder la photo",
          variant: "destructive"
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const getImageTypeLabel = (type: string) => {
    switch (type) {
      case 'measurement':
        return 'Photo de mesure';
      case 'fabric':
        return 'Photo de tissu';
      case 'reference':
        return 'Photo de référence';
      default:
        return 'Photo';
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          {title}
          {processingJobId && (
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {getImageTypeLabel(imageType)} - Formats acceptés: JPG, PNG, WebP
          </p>
          
          {isAnyProcessing ? (
            <Button disabled className="w-full" data-testid="button-photo-disabled">
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Téléchargement...
                </>
              ) : (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyse IA en cours...
                </>
              )}
            </Button>
          ) : (
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={10 * 1024 * 1024} // 10MB for images
              onGetUploadParameters={handleGetUploadParameters}
              onComplete={handleUploadComplete}
              buttonClassName="w-full"
            >
              <Camera className="w-4 h-4 mr-2" />
              Choisir une photo
            </ObjectUploader>
          )}
          
          <div className="text-xs text-muted-foreground text-center">
            Taille maximale: 10MB
          </div>

          {/* AI Processing Status for measurement photos */}
          {processingJobId && imageType === 'measurement' && (
            <AIProcessingStatus
              jobId={processingJobId}
              jobType="image_measurement_extraction"
              onComplete={(aiResult) => {
                // Provide consistent callback payload with image and AI result
                onPhotoUploaded?.({
                  image: createdImage,
                  aiResult
                });
                setProcessingJobId(null);
                setCreatedImage(null);
              }}
              onError={() => {
                setProcessingJobId(null);
                setCreatedImage(null);
              }}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}