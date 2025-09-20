import { Scissors, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type UserRole = "tailor" | "client";

interface RoleSelectorProps {
  onRoleSelect: (role: UserRole) => void;
  className?: string;
}

export default function RoleSelector({ onRoleSelect, className }: RoleSelectorProps) {
  return (
    <div className={cn("p-6 space-y-6 max-w-2xl mx-auto", className)}>
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
          <Scissors size={32} className="text-primary-foreground" />
        </div>
        <h1 className="text-3xl font-bold text-foreground">
          Sama Yéere
        </h1>
        <p className="text-lg text-muted-foreground">
          Système de gestion de couture moderne
        </p>
        <p className="text-sm text-muted-foreground">
          Choisissez votre profil pour continuer
        </p>
      </div>

      {/* Role Selection */}
      <div className="grid gap-6">
        {/* Tailor Role */}
        <Card 
          className="hover-elevate cursor-pointer transition-all duration-200 border-2 hover:border-primary/50"
          onClick={() => onRoleSelect("tailor")}
          data-testid="card-role-tailor"
        >
          <CardHeader className="text-center pb-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
              <Scissors size={24} className="text-primary" />
            </div>
            <CardTitle className="text-xl">Je suis Tailleur</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-3">
            <p className="text-muted-foreground">
              Gérez vos commandes, planifiez votre travail et communiquez avec vos clients
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-status-inProgress rounded-full" />
                Gestion des commandes
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-status-completed rounded-full" />
                Planning intelligent
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-primary rounded-full" />
                Communication vocale
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-status-pending rounded-full" />
                Rapports détaillés
              </div>
            </div>
            <Button className="w-full mt-4" data-testid="button-select-tailor">
              Accéder au tableau de bord
            </Button>
          </CardContent>
        </Card>

        {/* Client Role */}
        <Card 
          className="hover-elevate cursor-pointer transition-all duration-200 border-2 hover:border-primary/50"
          onClick={() => onRoleSelect("client")}
          data-testid="card-role-client"
        >
          <CardHeader className="text-center pb-4">
            <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-3">
              <User size={24} className="text-secondary-foreground" />
            </div>
            <CardTitle className="text-xl">Je suis Client</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-3">
            <p className="text-muted-foreground">
              Commandez facilement vos vêtements sur mesure avec la voix ou des photos
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-primary rounded-full" />
                Commande vocale
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-status-inProgress rounded-full" />
                Mesures par photo
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-status-pending rounded-full" />
                Suivi en temps réel
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-status-completed rounded-full" />
                Notifications SMS
              </div>
            </div>
            <Button variant="secondary" className="w-full mt-4" data-testid="button-select-client">
              Passer une commande
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Language Note */}
      <div className="text-center">
        <p className="text-xs text-muted-foreground">
          Interface disponible en Wolof et Français • Commandes vocales supportées
        </p>
      </div>
    </div>
  );
}