import { useState } from "react";
import { Camera, Mic, Eye, Clock, CheckCircle, Phone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import VoiceInput from "./VoiceInput";
import { cn } from "@/lib/utils";

interface ClientOrder {
  id: string;
  outfitType: string;
  status: "pending" | "measuring" | "cutting" | "sewing" | "ready" | "completed";
  deliveryDate: string;
  tailorName: string;
  tailorPhone?: string;
  progress: number;
}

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
  // todo: remove mock functionality
  const [currentOrders] = useState<ClientOrder[]>([
    {
      id: "order-001",
      outfitType: "Boubou traditionnel",
      status: "sewing",
      deliveryDate: new Date(Date.now() + 3 * 86400000).toISOString(),
      tailorName: "Maître Diop",
      tailorPhone: "+221 77 123 4567",
      progress: 75
    },
    {
      id: "order-002", 
      outfitType: "Robe de soirée",
      status: "ready",
      deliveryDate: new Date(Date.now() + 86400000).toISOString(),
      tailorName: "Maître Faye",
      tailorPhone: "+221 78 987 6543",
      progress: 100
    }
  ]);

  const handleVoiceRecording = (audioBlob: Blob) => {
    console.log('Voice order recorded:', audioBlob.size);
    onNewOrderVoice?.();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long'
    });
  };

  const getStatusColor = (status: ClientOrder['status']) => {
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
      {currentOrders.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Mes commandes</h2>
          
          {currentOrders.map(order => {
            const StatusIcon = statusIcons[order.status];
            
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
                        Tailleur: {order.tailorName}
                      </p>
                    </div>
                    
                    <Badge variant="secondary" className="gap-1">
                      <StatusIcon size={14} className={getStatusColor(order.status)} />
                      {statusLabels[order.status]}
                    </Badge>
                  </div>

                  {/* Progress */}
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progression</span>
                      <span className="font-medium">{order.progress}%</span>
                    </div>
                    <Progress value={order.progress} className="h-2" />
                  </div>

                  {/* Delivery Date */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock size={14} className="text-muted-foreground" />
                      <span className="text-muted-foreground">
                        Livraison prévue: {formatDate(order.deliveryDate)}
                      </span>
                    </div>

                    {order.tailorPhone && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log(`Calling tailor: ${order.tailorPhone}`);
                        }}
                        className="gap-1"
                        data-testid={`button-call-tailor-${order.id}`}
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