import { Calendar, Clock, User, Scissors, Phone } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export interface Order {
  id: string;
  customerName: string;
  customerPhone?: string | null;
  customerAvatar?: string;
  outfitType: string;
  status: "urgent" | "inProgress" | "completed" | "pending" | "measuring" | "cutting" | "sewing" | "ready";
  deliveryDate: string;
  measurements?: {
    chest?: number;
    waist?: number;
    hips?: number;
    length?: number;
  };
  fabric?: string | null;
  priority?: "high" | "medium" | "low";
  // Additional fields from database
  clientId?: string;
  tailorId?: string | null;
  notes?: string | null;
  totalAmount?: string | null;
  progress?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface OrderCardProps {
  order: Order;
  onViewDetails?: (orderId: string) => void;
  onCallCustomer?: (phone: string) => void;
  className?: string;
  compact?: boolean;
}

const statusConfig = {
  urgent: {
    label: "Urgent",
    color: "bg-status-urgent text-status-urgent",
    bgColor: "bg-status-urgent/10"
  },
  inProgress: {
    label: "En cours",
    color: "bg-status-inProgress text-status-inProgress", 
    bgColor: "bg-status-inProgress/10"
  },
  measuring: {
    label: "Prise de mesures",
    color: "bg-status-inProgress text-status-inProgress", 
    bgColor: "bg-status-inProgress/10"
  },
  cutting: {
    label: "Découpe",
    color: "bg-status-inProgress text-status-inProgress", 
    bgColor: "bg-status-inProgress/10"
  },
  sewing: {
    label: "Couture",
    color: "bg-status-inProgress text-status-inProgress", 
    bgColor: "bg-status-inProgress/10"
  },
  ready: {
    label: "Prêt",
    color: "bg-status-completed text-status-completed",
    bgColor: "bg-status-completed/10"
  },
  completed: {
    label: "Terminé",
    color: "bg-status-completed text-status-completed",
    bgColor: "bg-status-completed/10"
  },
  pending: {
    label: "En attente",
    color: "bg-status-pending text-status-pending",
    bgColor: "bg-status-pending/10"
  }
};

export default function OrderCard({ 
  order, 
  onViewDetails, 
  onCallCustomer, 
  className, 
  compact = false 
}: OrderCardProps) {
  const statusInfo = statusConfig[order.status];
  const deliveryDate = new Date(order.deliveryDate);
  const isOverdue = deliveryDate < new Date() && order.status !== "completed";
  
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short'
    });
  };

  return (
    <Card 
      className={cn(
        "hover-elevate transition-all duration-200 cursor-pointer",
        isOverdue && "border-l-4 border-l-status-urgent",
        className
      )}
      onClick={() => onViewDetails?.(order.id)}
      data-testid={`card-order-${order.id}`}
    >
      <CardHeader className={cn("pb-3", compact && "pb-2")}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className={cn("h-10 w-10", compact && "h-8 w-8")}>
              <AvatarImage src={order.customerAvatar} />
              <AvatarFallback className="bg-primary text-primary-foreground text-sm font-medium">
                {getInitials(order.customerName)}
              </AvatarFallback>
            </Avatar>
            
            <div className="min-w-0 flex-1">
              <h3 className={cn(
                "font-semibold truncate",
                compact ? "text-sm" : "text-base"
              )}>
                {order.customerName}
              </h3>
              <p className={cn(
                "text-muted-foreground truncate",
                compact ? "text-xs" : "text-sm"
              )}>
                {order.outfitType}
              </p>
            </div>
          </div>
          
          <Badge 
            variant="secondary"
            className={cn(
              "whitespace-nowrap text-xs font-medium",
              statusInfo.color
            )}
          >
            {statusInfo.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className={cn("pt-0", compact && "space-y-2")}>
        <div className={cn(
          "flex items-center gap-4 text-sm text-muted-foreground",
          compact && "text-xs gap-2"
        )}>
          <div className="flex items-center gap-1">
            <Calendar size={compact ? 14 : 16} />
            <span>{formatDate(deliveryDate)}</span>
            {isOverdue && (
              <Clock size={compact ? 12 : 14} className="text-status-urgent ml-1" />
            )}
          </div>
          
          {order.fabric && (
            <div className="flex items-center gap-1">
              <Scissors size={compact ? 14 : 16} />
              <span className="truncate">{order.fabric}</span>
            </div>
          )}
        </div>

        {!compact && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-xs text-muted-foreground">
              Commande #{order.id.slice(-6)}
            </div>
            
            {order.customerPhone && (
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  onCallCustomer?.(order.customerPhone!);
                }}
                className="h-8"
                data-testid={`button-call-${order.id}`}
              >
                <Phone size={14} className="mr-1" />
                Appeler
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}