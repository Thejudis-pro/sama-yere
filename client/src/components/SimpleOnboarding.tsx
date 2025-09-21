import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Loader2, MapPin, User, SkipForward } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/contexts/AuthContext";

interface SimpleOnboardingProps {
  onComplete: () => void;
}

export default function SimpleOnboarding({ onComplete }: SimpleOnboardingProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [workshopName, setWorkshopName] = useState('');
  const [workshopLocation, setWorkshopLocation] = useState('');
  const { toast } = useToast();

  const isTailor = user?.role === 'tailor';

  const handleSubmit = async () => {
    if (isTailor && (!workshopName.trim() || !workshopLocation.trim())) {
      toast({
        title: "Informations requises",
        description: "Veuillez remplir le nom et la localisation de votre atelier",
        variant: "destructive",
      });
      return;
    }

    if (!isTailor && !firstName.trim()) {
      toast({
        title: "Information requise",
        description: "Veuillez entrer votre prénom",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await apiRequest('POST', '/api/onboarding/profile', {
        firstName: isTailor ? undefined : firstName.trim(),
        workshopName: isTailor ? workshopName.trim() : undefined,
        workshopLocation: isTailor ? workshopLocation.trim() : undefined,
        completedOnboarding: true
      });

      toast({
        title: "Profil créé",
        description: "Votre profil a été configuré avec succès !",
      });

      onComplete();
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la création du profil",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    setLoading(true);
    try {
      await apiRequest('POST', '/api/onboarding/skip', {});
      
      toast({
        title: "Configuration ignorée",
        description: "Vous pourrez configurer votre profil plus tard",
      });
      
      onComplete();
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de l'ignorance de la configuration",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-terracotta-50 to-sand-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-terracotta-100 rounded-full flex items-center justify-center mb-4">
            {isTailor ? (
              <MapPin className="h-8 w-8 text-terracotta-600" />
            ) : (
              <User className="h-8 w-8 text-terracotta-600" />
            )}
          </div>
          <CardTitle>
            {isTailor ? "Informations de l'atelier" : "Informations personnelles"}
          </CardTitle>
          <CardDescription>
            {isTailor 
              ? "Configurez les détails de votre atelier" 
              : "Dites-nous comment vous appeler"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isTailor ? (
            <>
              <div className="space-y-2">
                <label htmlFor="workshop-name" className="text-sm font-medium">
                  Nom de l'atelier
                </label>
                <Input
                  id="workshop-name"
                  data-testid="input-workshop-name"
                  placeholder="Ex: Atelier Fatou Couture"
                  value={workshopName}
                  onChange={(e) => setWorkshopName(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label htmlFor="workshop-location" className="text-sm font-medium">
                  Localisation
                </label>
                <Input
                  id="workshop-location"
                  data-testid="input-workshop-location"
                  placeholder="Ex: Médina, Dakar"
                  value={workshopLocation}
                  onChange={(e) => setWorkshopLocation(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <label htmlFor="first-name" className="text-sm font-medium">
                Prénom
              </label>
              <Input
                id="first-name"
                data-testid="input-first-name"
                placeholder="Ex: Amadou"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
          )}
          
          <div className="flex gap-2">
            <Button 
              data-testid="button-complete-onboarding"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Terminer
            </Button>
          </div>
          
          <Separator />
          
          <Button 
            data-testid="button-skip-onboarding"
            variant="ghost" 
            onClick={handleSkip}
            disabled={loading}
            className="w-full"
          >
            <SkipForward className="mr-2 h-4 w-4" />
            Passer pour l'instant
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}