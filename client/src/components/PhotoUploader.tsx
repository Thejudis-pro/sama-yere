import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, Upload, Loader2, Image as ImageIcon } from "lucide-react";
import { ObjectUploader } from "./ObjectUploader";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PhotoUploaderProps {
  orderId?: string;
  imageType: "measurement" | "fabric" | "reference";
  onPhotoUploaded?: (image: any) => void;
  title?: string;
}

export function PhotoUploader({ 
  orderId, 
  imageType, 
  onPhotoUploaded,
  title = "Télécharger une photo"
}: PhotoUploaderProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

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
        const image = await response.json();

        toast({
          title: "Succès",
          description: "Photo téléchargée avec succès"
        });

        onPhotoUploaded?.(image);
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
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {getImageTypeLabel(imageType)} - Formats acceptés: JPG, PNG, WebP
          </p>
          
          <ObjectUploader
            maxNumberOfFiles={1}
            maxFileSize={10 * 1024 * 1024} // 10MB for images
            onGetUploadParameters={handleGetUploadParameters}
            onComplete={handleUploadComplete}
            buttonClassName="w-full"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Téléchargement...
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 mr-2" />
                Choisir une photo
              </>
            )}
          </ObjectUploader>
          
          <div className="text-xs text-muted-foreground text-center">
            Taille maximale: 10MB
          </div>
        </div>
      </CardContent>
    </Card>
  );
}