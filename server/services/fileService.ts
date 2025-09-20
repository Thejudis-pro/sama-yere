import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

export class FileService {
  private uploadsDir = path.join(process.cwd(), "uploads");
  private audioDir = path.join(this.uploadsDir, "audio");
  private imageDir = path.join(this.uploadsDir, "images");

  constructor() {
    // Ensure upload directories exist
    this.ensureDirectories();
  }

  private ensureDirectories() {
    [this.uploadsDir, this.audioDir, this.imageDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async saveAudioFile(buffer: Buffer, originalName?: string): Promise<string> {
    const extension = path.extname(originalName || "audio.wav") || ".wav";
    const filename = `${Date.now()}-${randomUUID()}${extension}`;
    const filePath = path.join(this.audioDir, filename);
    
    await fs.promises.writeFile(filePath, buffer);
    
    // Return URL path that can be served by Express
    return `/uploads/audio/${filename}`;
  }

  async saveImageFile(buffer: Buffer, originalName?: string): Promise<string> {
    const extension = path.extname(originalName || "image.jpg") || ".jpg";
    const filename = `${Date.now()}-${randomUUID()}${extension}`;
    const filePath = path.join(this.imageDir, filename);
    
    await fs.promises.writeFile(filePath, buffer);
    
    // Return URL path that can be served by Express
    return `/uploads/images/${filename}`;
  }

  async deleteFile(urlPath: string): Promise<boolean> {
    try {
      // Convert URL path to filesystem path
      const relativePath = urlPath.replace("/uploads/", "");
      const fullPath = path.join(this.uploadsDir, relativePath);
      
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error deleting file:", error);
      return false;
    }
  }

  getUploadsDirectory(): string {
    return this.uploadsDir;
  }
}

export const fileService = new FileService();