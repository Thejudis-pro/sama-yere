import { useState } from "react";
import { Camera, Mic, Eye, Clock, CheckCircle, Phone, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import VoiceInput from "./VoiceInput";
import { cn } from "@/lib/utils";
import { useOrders, useVoiceProcessing, useCreateOrderFromVoice } from "@/hooks/useApi";
import { useUser } from "@/contexts/UserContext";
import { queryClient } from "@/lib/queryClient";

type OrderStatus = "pending" | "measuring" | "cutting" | "sewing" | "ready" | "completed";

interface ClientInterfaceProps {
  onNewOrderVoice?: () => void;
  onNewOrderPhoto?: () => void;
  onViewOrder?: (orderId: string) => void;
  className?: string;
}

const statusLabels = {
  pending: "En attente",
  measuring: "Prise de mesures",
  cutting: "Découpe",
  sewing: "Couture",
  ready: "Prêt",
  completed: "Terminé"
};

const statusIcons = {
  pending: Clock,
  measuring: Camera, 
  cutting: Camera,
  sewing: Camera,
  ready: CheckCircle,
  completed: CheckCircle
};

export default function ClientInterface({
  onNewOrderVoice,
  onNewOrderPhoto,
  onViewOrder,
  className
}: ClientInterfaceProps) {
  const { currentUser } = useUser();
  const { toast } = useToast();
  const voiceProcessing = useVoiceProcessing();
  const createOrderFromVoice = useCreateOrderFromVoice();
  
  // Fetch orders for current user
  const { 
    data: orders = [], 
    isLoading: ordersLoading, 
    error: ordersError 
  } = useOrders({ 
    userId: currentUser?.id 
  });

  const handleVoiceRecording = async (audioBlob: Blob) => {
    if (!currentUser) {
      toast({
        title: "Erreur",
        description: "Vous devez être connecté pour enregistrer une commande vocale",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('Processing voice order:', audioBlob.size, 'bytes');
      
      const result = await voiceProcessing.mutateAsync({
        audioBlob,
        userId: currentUser.id,
        language: currentUser.language as "wolof" | "french" || "wolof"
      });

      console.log('Voice processing result:', result);
      
      // If the voice processing extracted order data, try to create the order
      if (result.extractedData && result.extractedData.isOrderRequest) {
        try {
          const orderResult = await createOrderFromVoice.mutateAsync({
            voiceRecordingId: result.id,
            tailorId: '667a797d-0148-42ae-8c0b-1ec426956650' // Fatou Diop - our test tailor
          });
          
          toast({
            title: "Commande créée avec succès!",
            description: `Type: ${orderResult.outfitType}, Livraison: ${new Date(orderResult.deliveryDate).toLocaleDateString()}`
          });
          
          // Refresh orders list
          queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        } catch (orderError) {
          console.error('Order creation error:', orderError);
          toast({
            title: "Enregistrement traité",
            description: "Votre message a été enregistré mais la commande n'a pas pu être créée automatiquement",
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "Commande vocale traitée",
          description: result.transcription || "Votre message a été enregistré avec succès",
        });
      }
      
      onNewOrderVoice?.();
    } catch (error) {
      console.error('Voice processing error:', error);
      toast({
        title: "Erreur de traitement",
        description: "Impossible de traiter votre commande vocale. Veuillez réessayer.",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-status-pending';
      case 'measuring':
      case 'cutting':  
      case 'sewing':
        return 'text-status-inProgress';
      case 'ready':
      case 'completed':
        return 'text-status-completed';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <div className={cn("p-6 space-y-6 max-w-2xl mx-auto", className)}>
      {/* Welcome Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-foreground">
          Bienvenue chez Sama Yéere
        </h1>
        <p className="text-muted-foreground">
          Commandez facilement vos vêtements sur mesure
        </p>
      </div>

      {/* New Order Section */}
      <Card className="bg-gradient-to-r from-primary/5 to-primary/10">
        <CardHeader>
          <CardTitle className="text-center text-lg">
            Nouvelle commande
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-center text-sm text-muted-foreground">
            Choisissez votre méthode préférée pour passer commande
          </p>
          
          {/* Voice Order */}
          <div className="text-center space-y-3">
            <div className="bg-background rounded-lg p-6">
              <VoiceInput 
                size="lg"
                onRecordingComplete={handleVoiceRecording}
                label="Parlez en Wolof ou Français"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Décrivez votre commande à voix haute
            </p>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="flex-1 border-t border-border"></div>
            <span className="text-sm text-muted-foreground">ou</span>
            <div className="flex-1 border-t border-border"></div>
          </div>

          {/* Photo Order */}
          <div className="text-center">
            <Button
              size="lg"
              variant="outline"
              onClick={onNewOrderPhoto}
              className="w-full gap-3 h-16"
              data-testid="button-photo-order"
            >
              <Camera size={24} />
              <div className="text-left">
                <div className="font-medium">Prendre une photo</div>
                <div className="text-sm text-muted-foreground">
                  Pour les mesures automatiques
                </div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Current Orders */}
      {ordersLoading ? (
        <div className="flex justify-center items-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Chargement de vos commandes...</span>
        </div>
      ) : ordersError ? (
        <div className="text-center p-8 text-destructive">
          Erreur lors du chargement des commandes
        </div>
      ) : orders.length > 0 ? (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Mes commandes</h2>
          
          {orders.map(order => {
            const StatusIcon = statusIcons[order.status as keyof typeof statusIcons] || Clock;
            
            return (
              <Card 
                key={order.id} 
                className="hover-elevate cursor-pointer"
                onClick={() => onViewOrder?.(order.id)}
                data-testid={`card-client-order-${order.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="space-y-1">
                      <h3 className="font-semibold">{order.outfitType}</h3>
                      <p className="text-sm text-muted-foreground">
                        Client: {order.customerName}
                      </p>
                    </div>
                    
                    <Badge variant="secondary" className="gap-1">
                      <StatusIcon size={14} className={getStatusColor(order.status)} />
                      {statusLabels[order.status as keyof typeof statusLabels] || order.status}
                    </Badge>
                  </div>

                  {/* Progress */}
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progression</span>
                      <span className="font-medium">{order.progress || 0}%</span>
                    </div>
                    <Progress value={order.progress || 0} className="h-2" />
                  </div>

                  {/* Delivery Date */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock size={14} className="text-muted-foreground" />
                      <span className="text-muted-foreground">
                        Livraison prévue: {formatDate(typeof order.deliveryDate === 'string' ? order.deliveryDate : order.deliveryDate.toISOString())}
                      </span>
                    </div>

                    {order.customerPhone && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log(`Calling client: ${order.customerPhone}`);
                        }}
                        className="gap-1"
                        data-testid={`button-call-client-${order.id}`}
                      >
                        <Phone size={14} />
                        Appeler
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center p-8 text-muted-foreground">
          <Eye className="mx-auto h-12 w-12 mb-4 opacity-50" />
          <p>Aucune commande pour le moment</p>
          <p className="text-sm">Utilisez les options ci-dessus pour passer votre première commande</p>
        </div>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Actions rapides</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <Button
            variant="outline"
            className="h-16 flex-col gap-2"
            onClick={() => onViewOrder?.('history')}
            data-testid="button-order-history"
          >
            <Eye size={20} />
            <span className="text-sm">Historique</span>
          </Button>
          
          <Button
            variant="outline" 
            className="h-16 flex-col gap-2"
            onClick={() => console.log('Opening help')}
            data-testid="button-help"
          >
            <Phone size={20} />
            <span className="text-sm">Aide</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}