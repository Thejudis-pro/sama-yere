import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Loader2, Phone, MessageSquare, User, Scissors } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export interface AuthUser {
  id: string;
  name: string;
  phone: string | null;
  role: 'client' | 'tailor';
  language: string;
}

interface PhoneAuthProps {
  onAuthSuccess: (user: AuthUser, token: string) => void;
}

export default function PhoneAuth({ onAuthSuccess }: PhoneAuthProps) {
  const [step, setStep] = useState<'role' | 'phone' | 'otp'>('role');
  const [selectedRole, setSelectedRole] = useState<'client' | 'tailor'>('client');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSendOtp = async () => {
    if (!phone.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer votre numéro de téléphone",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await apiRequest('POST', '/api/auth/send-otp', {
        phone: phone.trim(),
        role: selectedRole
      });

      toast({
        title: "Code envoyé",
        description: "Votre code de vérification a été envoyé par SMS",
      });
      setStep('otp');
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de l'envoi du code",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim() || otp.length !== 6) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer le code à 6 chiffres",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await apiRequest('POST', '/api/auth/verify-otp', {
        phone: phone.trim(),
        code: otp.trim(),
        role: selectedRole
      });

      const data = await response.json();
      
      // Store token in localStorage
      localStorage.setItem('sama_yeere_token', data.token);
      
      toast({
        title: "Connexion réussie",
        description: `Bienvenue dans Sama Yéere !`,
      });

      onAuthSuccess(data.user, data.token);
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Code de vérification invalide",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatPhoneNumber = (value: string) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, '');
    
    // Format for Senegalese numbers (+221)
    if (digits.startsWith('221')) {
      return `+${digits}`;
    } else if (digits.length > 0) {
      return `+221${digits}`;
    }
    return '';
  };

  if (step === 'role') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-terracotta-50 to-sand-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-20 h-20 bg-terracotta-100 rounded-full flex items-center justify-center mb-4">
              <div className="text-3xl">🇸🇳</div>
            </div>
            <CardTitle className="text-2xl text-indigo-900">Sama Yéere</CardTitle>
            <CardDescription>
              Gestion de couture numérique pour le Sénégal
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Button
                data-testid="button-select-client"
                variant={selectedRole === 'client' ? 'default' : 'outline'}
                className="w-full h-16 text-left justify-start"
                onClick={() => setSelectedRole('client')}
              >
                <User className="mr-3 h-6 w-6" />
                <div>
                  <div className="font-semibold">Je suis un client</div>
                  <div className="text-sm opacity-70">Commander des vêtements</div>
                </div>
              </Button>
              
              <Button
                data-testid="button-select-tailor"
                variant={selectedRole === 'tailor' ? 'default' : 'outline'}
                className="w-full h-16 text-left justify-start"
                onClick={() => setSelectedRole('tailor')}
              >
                <Scissors className="mr-3 h-6 w-6" />
                <div>
                  <div className="font-semibold">Je suis un tailleur</div>
                  <div className="text-sm opacity-70">Gérer mon atelier</div>
                </div>
              </Button>
            </div>
            
            <Button 
              data-testid="button-continue-role"
              className="w-full" 
              onClick={() => setStep('phone')}
            >
              Continuer
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'phone') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-terracotta-50 to-sand-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-terracotta-100 rounded-full flex items-center justify-center mb-4">
              <Phone className="h-8 w-8 text-terracotta-600" />
            </div>
            <CardTitle>Vérification du téléphone</CardTitle>
            <CardDescription>
              Entrez votre numéro pour recevoir un code de vérification
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="phone" className="text-sm font-medium">
                Numéro de téléphone
              </label>
              <Input
                id="phone"
                data-testid="input-phone"
                type="tel"
                placeholder="+221 XX XXX XX XX"
                value={phone}
                onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
                className="text-lg"
              />
            </div>
            
            <div className="flex gap-2">
              <Button 
                data-testid="button-back-to-role"
                variant="outline" 
                onClick={() => setStep('role')}
                className="flex-1"
              >
                Retour
              </Button>
              <Button 
                data-testid="button-send-otp"
                onClick={handleSendOtp}
                disabled={loading || !phone.trim()}
                className="flex-1"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Envoyer le code
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-terracotta-50 to-sand-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-terracotta-100 rounded-full flex items-center justify-center mb-4">
            <MessageSquare className="h-8 w-8 text-terracotta-600" />
          </div>
          <CardTitle>Entrez le code</CardTitle>
          <CardDescription>
            Code envoyé au {phone}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="otp" className="text-sm font-medium">
              Code de vérification
            </label>
            <Input
              id="otp"
              data-testid="input-otp"
              type="text"
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="text-lg text-center tracking-widest"
              maxLength={6}
            />
          </div>
          
          <div className="flex gap-2">
            <Button 
              data-testid="button-back-to-phone"
              variant="outline" 
              onClick={() => setStep('phone')}
              className="flex-1"
            >
              Retour
            </Button>
            <Button 
              data-testid="button-verify-otp"
              onClick={handleVerifyOtp}
              disabled={loading || otp.length !== 6}
              className="flex-1"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Vérifier
            </Button>
          </div>
          
          <Separator />
          
          <Button 
            data-testid="button-resend-otp"
            variant="ghost" 
            onClick={handleSendOtp}
            disabled={loading}
            className="w-full"
          >
            Renvoyer le code
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}