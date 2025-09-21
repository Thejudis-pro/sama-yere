import jwt from 'jsonwebtoken';
import { storage } from '../storage';
import type { User, InsertUser } from '@shared/schema';

const JWT_SECRET = process.env.SESSION_SECRET || 'sama-yeere-default-secret';
const OTP_EXPIRY_MINUTES = 5;

// Initialize Twilio client
let twilioClient: any = null;
const initTwilio = async () => {
  if (!twilioClient) {
    const twilio = await import('twilio');
    twilioClient = twilio.default(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
  return twilioClient;
};

export interface AuthTokenPayload {
  userId: string;
  phone: string;
  role: 'client' | 'tailor';
}

export class AuthService {
  // Generate a 6-digit OTP code
  generateOtpCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Send OTP via SMS using Twilio
  async sendOtp(phone: string): Promise<{ success: boolean; message: string }> {
    // Clean phone number format and ensure it starts with +221 for Senegal
    const digitsOnly = phone.replace(/\D/g, '');
    // For storing in DB, use just digits without country code prefix
    const cleanPhone = digitsOnly.startsWith('221') ? digitsOnly.substring(3) : digitsOnly;
    // For Twilio, always use full international format
    const formattedPhone = digitsOnly.startsWith('221') ? `+${digitsOnly}` : `+221${digitsOnly}`;
    
    try {
      // Generate OTP code
      const code = this.generateOtpCode();
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

      // Store OTP in database
      await storage.createOtp({
        phone: cleanPhone,
        code,
        expiresAt
      });

      // Send SMS via Twilio
      const client = await initTwilio();
      
      // Use either phone number or messaging service SID
      const messageOptions: any = {
        body: `Votre code de vérification Sama Yéere est: ${code}. Ce code expire dans ${OTP_EXPIRY_MINUTES} minutes.`,
        to: formattedPhone
      };
      
      if (process.env.TWILIO_PHONE_NUMBER) {
        messageOptions.from = process.env.TWILIO_PHONE_NUMBER;
      } else if (process.env.TWILIO_SERVICE_SID) {
        messageOptions.messagingServiceSid = process.env.TWILIO_SERVICE_SID;
      } else {
        throw new Error('No Twilio phone number or service SID configured');
      }
      
      const message = await client.messages.create(messageOptions);
      console.log(`SMS sent successfully to ${formattedPhone}, SID: ${message.sid}`);
      
      return {
        success: true,
        message: `Code de vérification envoyé au ${formattedPhone}`
      };
    } catch (error) {
      console.error('Error sending OTP via Twilio:', error);
      // Fallback: Log the OTP code that was already stored - we need to get it from the database
      try {
        const otpRecord = await storage.getOtpByPhone(cleanPhone);
        if (otpRecord) {
          console.log(`FALLBACK - OTP Code for ${cleanPhone}: ${otpRecord.code} (stored in database)`);
        }
      } catch (dbError) {
        console.error('Could not retrieve OTP for fallback logging:', dbError);
      }
      
      return {
        success: false,
        message: 'Erreur lors de l\'envoi du SMS. Veuillez réessayer.'
      };
    }
  }

  // Verify OTP and create user session
  async verifyOtpAndLogin(phone: string, code: string, role: 'client' | 'tailor'): Promise<{
    success: boolean;
    user?: User;
    token?: string;
    message: string;
  }> {
    try {
      // Clean phone number
      const cleanPhone = phone.replace(/\D/g, '');

      // Verify OTP
      const validOtp = await storage.verifyOtp(cleanPhone, code);
      if (!validOtp) {
        return {
          success: false,
          message: 'Code de vérification invalide ou expiré'
        };
      }

      // Check if user exists
      let user = await storage.getUserByPhone(cleanPhone);
      
      if (!user) {
        // Create new user
        const newUser: InsertUser = {
          name: role === 'tailor' ? 'Tailleur' : 'Client',
          phone: cleanPhone,
          role,
          language: 'french'
        };
        user = await storage.createUser(newUser);
      }

      // Generate JWT token
      const tokenPayload: AuthTokenPayload = {
        userId: user.id,
        phone: user.phone!,
        role: user.role as 'client' | 'tailor'
      };

      const token = jwt.sign(tokenPayload, JWT_SECRET, { 
        expiresIn: '30d' 
      });

      // Create user session
      await storage.createUserSession({
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      });

      return {
        success: true,
        user,
        token,
        message: 'Connexion réussie'
      };
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return {
        success: false,
        message: 'Erreur lors de la vérification du code'
      };
    }
  }

  // Verify JWT token and get user
  async verifyToken(token: string): Promise<{
    valid: boolean;
    user?: User;
    payload?: AuthTokenPayload;
  }> {
    try {
      // Verify JWT signature
      const payload = jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
      
      // Check if session exists in database
      const session = await storage.getUserSession(token);
      if (!session) {
        return { valid: false };
      }

      // Check if session is expired
      if (new Date() > new Date(session.expiresAt)) {
        await storage.deleteUserSession(token);
        return { valid: false };
      }

      // Get user data
      const user = await storage.getUser(payload.userId);
      if (!user) {
        return { valid: false };
      }

      return {
        valid: true,
        user,
        payload
      };
    } catch (error) {
      console.error('Error verifying token:', error);
      return { valid: false };
    }
  }

  // Logout user (delete session)
  async logout(token: string): Promise<boolean> {
    try {
      return await storage.deleteUserSession(token);
    } catch (error) {
      console.error('Error logging out:', error);
      return false;
    }
  }

  // Clean expired sessions and OTPs
  async cleanupExpired(): Promise<void> {
    try {
      await storage.deleteExpiredOtps();
      await storage.deleteExpiredSessions();
    } catch (error) {
      console.error('Error cleaning up expired items:', error);
    }
  }
}

export const authService = new AuthService();