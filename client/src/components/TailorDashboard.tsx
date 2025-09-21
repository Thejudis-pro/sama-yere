import { useState } from "react";
import { Calendar, Plus, Users, Clock, TrendingUp, Mic, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import OrderCard, { Order } from "./OrderCard";
import VoiceInput from "./VoiceInput";
import { VoiceRecorder } from "./VoiceRecorder";
import { PhotoUploader } from "./PhotoUploader";
import { cn } from "@/lib/utils";
import { useOrdersByTailor, useUpdateOrder } from "@/hooks/useApi";
import { useUser } from "@/contexts/UserContext";
import { useToast } from "@/hooks/use-toast";

interface TailorDashboardProps {
  onNewOrder?: () => void;
  onViewCalendar?: () => void;
  onViewOrder?: (orderId: string) => void;
  className?: string;
}

export default function TailorDashboard({
  onNewOrder,
  onViewCalendar, 
  onViewOrder,
  className
}: TailorDashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTab, setSelectedTab] = useState("all");
  const { currentUser } = useUser();
  const { toast } = useToast();
  const updateOrder = useUpdateOrder();

  // Create mock tailor user for testing - in production this would come from auth
  const tailorId = "667a797d-0148-42ae-8c0b-1ec426956650"; // Fatou Diop - our test tailor
  
  // Fetch orders assigned to this tailor
  const { 
    data: orders = [], 
    isLoading, 
    error 
  } = useOrdersByTailor(tailorId);

  // todo: remove mock functionality when API supports tailor queries
  const mockOrders: Order[] = [
    {
      id: "order-001",
      customerName: "Fatou Diallo",
      customerPhone: "+221 77 123 4567",
      outfitType: "Boubou traditionnel",
      status: "urgent",
      deliveryDate: new Date(Date.now() - 86400000).toISOString(),
      fabric: "Bazin riche bleu",
      measurements: { chest: 95, waist: 80, hips: 100, length: 140 }
    },
    {
      id: "order-002", 
      customerName: "Amadou Ndiaye",
      customerPhone: "+221 78 987 6543",
      outfitType: "Costume 3 pièces",
      status: "inProgress",
      deliveryDate: new Date(Date.now() + 3 * 86400000).toISOString(),
      fabric: "Laine grise",
      measurements: { chest: 102, waist: 85, hips: 95, length: 175 }
    },
    {
      id: "order-003",
      customerName: "Aïssatou Ba", 
      customerPhone: "+221 76 555 1234",
      outfitType: "Robe de soirée",
      status: "completed",
      deliveryDate: new Date(Date.now() - 2 * 86400000).toISOString(),
      fabric: "Soie rose"
    },
    {
      id: "order-004",
      customerName: "Cheikh Sy",
      outfitType: "Kaftan brodé",
      status: "pending",
      deliveryDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      fabric: "Coton blanc"
    },
    {
      id: "order-005",
      customerName: "Mariama Sall",
      customerPhone: "+221 77 888 9999",
      outfitType: "Tailleur femme",
      status: "inProgress", 
      deliveryDate: new Date(Date.now() + 5 * 86400000).toISOString(),
      fabric: "Wax multicolore"
    }
  ];

  // Use real orders data with fallback to mock orders for demonstration
  // Type cast database orders to match frontend Order interface
  const typedOrders: Order[] = orders.map(order => ({
    ...order,
    customerPhone: order.customerPhone || undefined,
    fabric: order.fabric || undefined,
    deliveryDate: order.deliveryDate.toString(),
    status: (order.status as Order['status']) || 'pending'
  }));
  
  const displayOrders = typedOrders.length > 0 ? typedOrders : mockOrders;
  
  const stats = {
    totalOrders: displayOrders.length,
    urgentOrders: displayOrders.filter(o => o.status === "urgent").length,
    inProgress: displayOrders.filter(o => o.status === "inProgress" || o.status === "measuring" || o.status === "cutting" || o.status === "sewing").length,
    completed: displayOrders.filter(o => o.status === "completed" || o.status === "ready").length
  };

  const filteredOrders = displayOrders.filter(order => {
    const matchesSearch = order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.outfitType.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (selectedTab === "all") return matchesSearch;
    return matchesSearch && order.status === selectedTab;
  });

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      await updateOrder.mutateAsync({ id: orderId, status: newStatus });
      toast({
        title: "Statut mis à jour",
        description: `La commande a été mise à jour: ${newStatus}`,
      });
    } catch (error) {
      console.error('Status update error:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le statut de la commande",
        variant: "destructive",
      });
    }
  };

  const handleVoiceRecording = (audioBlob: Blob) => {
    console.log('Voice note recorded for dashboard:', audioBlob.size);
  };

  return (
    <div className={cn("p-6 space-y-6", className)}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Tableau de bord
          </h1>
          <p className="text-muted-foreground">
            Gérez vos commandes et planifiez votre travail
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <VoiceInput 
            size="sm"
            onRecordingComplete={handleVoiceRecording}
            label=""
          />
          <Button onClick={onNewOrder} className="gap-2" data-testid="button-new-order">
            <Plus size={16} />
            Nouvelle commande
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users size={16} />
              Total commandes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrders}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock size={16} />
              Urgentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-urgent">{stats.urgentOrders}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp size={16} />
              En cours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-inProgress">{stats.inProgress}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar size={16} />
              Terminées
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-completed">{stats.completed}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par client ou type de vêtement..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-orders"
          />
        </div>
        
        <Button
          variant="outline"
          onClick={onViewCalendar}
          className="gap-2"
          data-testid="button-view-calendar"
        >
          <Calendar size={16} />
          Calendrier
        </Button>
      </div>

      {/* Orders Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="all" data-testid="tab-all-orders">
            Tous
            <Badge variant="secondary" className="ml-2">
              {mockOrders.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="urgent" data-testid="tab-urgent-orders">
            Urgent
            <Badge variant="secondary" className="ml-2">
              {stats.urgentOrders}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="inProgress" data-testid="tab-inprogress-orders">
            En cours
            <Badge variant="secondary" className="ml-2">
              {stats.inProgress}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" data-testid="tab-pending-orders">
            Attente
          </TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-completed-orders">
            Terminé
          </TabsTrigger>
          <TabsTrigger value="media" data-testid="tab-media-uploads">
            Fichiers
          </TabsTrigger>
        </TabsList>

        <TabsContent value={selectedTab} className="mt-6">
          {selectedTab === "media" ? (
            <div className="grid gap-6 md:grid-cols-2">
              <VoiceRecorder 
                language="wolof"
                onRecordingComplete={(recording) => {
                  console.log("Voice recording saved:", recording);
                  toast({
                    title: "Succès",
                    description: "Enregistrement vocal sauvegardé"
                  });
                }}
              />
              <PhotoUploader 
                imageType="measurement"
                title="Photo de mesure"
                onPhotoUploaded={(image) => {
                  console.log("Photo uploaded:", image);
                  toast({
                    title: "Succès", 
                    description: "Photo de mesure téléchargée"
                  });
                }}
              />
              <PhotoUploader 
                imageType="fabric"
                title="Photo de tissu"
                onPhotoUploaded={(image) => {
                  console.log("Fabric photo uploaded:", image);
                  toast({
                    title: "Succès",
                    description: "Photo de tissu téléchargée"
                  });
                }}
              />
              <PhotoUploader 
                imageType="reference"
                title="Photo de référence"
                onPhotoUploaded={(image) => {
                  console.log("Reference photo uploaded:", image);
                  toast({
                    title: "Succès",
                    description: "Photo de référence téléchargée"
                  });
                }}
              />
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredOrders.length > 0 ? (
                filteredOrders.map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onViewDetails={onViewOrder}
                    onCallCustomer={(phone) => console.log(`Calling: ${phone}`)}
                  />
                ))
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <div className="text-muted-foreground text-center">
                      <Users size={48} className="mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Aucune commande trouvée</h3>
                      <p className="text-sm">
                        {searchTerm 
                          ? "Essayez de modifier votre recherche"
                          : "Commencez par ajouter votre première commande"
                        }
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}