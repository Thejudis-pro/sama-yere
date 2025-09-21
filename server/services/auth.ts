import jwt from 'jsonwebtoken';
import { storage } from '../storage';
import type { User, InsertUser } from '@shared/schema';

const JWT_SECRET = process.env.SESSION_SECRET || 'sama-yeere-default-secret';
const OTP_EXPIRY_MINUTES = 5;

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

  // Send OTP via SMS (mock implementation for now)
  async sendOtp(phone: string): Promise<{ success: boolean; message: string }> {
    try {
      // Clean phone number format
      const cleanPhone = phone.replace(/\D/g, '');
      
      // Generate OTP code
      const code = this.generateOtpCode();
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

      // Store OTP in database
      await storage.createOtp({
        phone: cleanPhone,
        code,
        expiresAt
      });

      // TODO: Integrate with actual SMS service (Twilio/Firebase)
      console.log(`OTP Code for ${cleanPhone}: ${code}`);
      
      return {
        success: true,
        message: `Code de vérification envoyé au ${cleanPhone}`
      };
    } catch (error) {
      console.error('Error sending OTP:', error);
      return {
        success: false,
        message: 'Erreur lors de l\'envoi du code de vérification'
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