import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { z } from "zod";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Schema for extracting order information from voice transcriptions
const OrderExtractionSchema = z.object({
  customerName: z.string().optional(),
  outfitType: z.string().optional(),
  fabric: z.string().optional(),
  deliveryDate: z.string().optional(),
  measurements: z.object({
    chest: z.number().optional(),
    waist: z.number().optional(),
    hips: z.number().optional(),
    length: z.number().optional(),
    shoulders: z.number().optional(),
    sleeves: z.number().optional(),
    neck: z.number().optional(),
  }).optional(),
  notes: z.string().optional(),
  confidence: z.number().min(0).max(1),
});

// Schema for extracting measurements from images
const MeasurementExtractionSchema = z.object({
  measurements: z.object({
    chest: z.number().optional(),
    waist: z.number().optional(),
    hips: z.number().optional(),
    length: z.number().optional(),
    shoulders: z.number().optional(),
  }),
  confidence: z.number().min(0).max(1),
  notes: z.string().optional(),
});

type OrderExtraction = z.infer<typeof OrderExtractionSchema>;
type MeasurementExtraction = z.infer<typeof MeasurementExtractionSchema>;

export class OpenAIService {
  /**
   * Transcribe audio file to text using Whisper
   */
  async transcribeAudio(audioBuffer: Buffer, language: "wolof" | "french" = "wolof"): Promise<{
    text: string;
    duration?: number;
  }> {
    try {
      // Create proper uploadable file using OpenAI's toFile helper
      const audioFile = await toFile(audioBuffer, "audio.wav");
      
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: "whisper-1",
        language: language === "wolof" ? "wo" : "fr", // Whisper language codes
        response_format: "verbose_json",
      });

      return {
        text: transcription.text,
        duration: transcription.duration,
      };
    } catch (error) {
      console.error("Error transcribing audio:", error);
      throw new Error("Failed to transcribe audio");
    }
  }

  /**
   * Extract order information from voice transcription
   */
  async extractOrderFromText(text: string, language: "wolof" | "french" = "wolof"): Promise<OrderExtraction> {
    try {
      const systemPrompt = language === "wolof" 
        ? `You are an expert at understanding Wolof language tailoring orders. Extract order information from the text. Common Wolof terms:
        - "boubou" = traditional robe
        - "kaftan" = kaftan dress  
        - "tailor" = tailleur (suit)
        - "ndaw" = measurement
        - "xeeti" = fabric
        - "bëkk" = delivery date
        - "dara" = measurements (chest, waist, hips)`
        : `You are an expert at understanding French tailoring orders. Extract order information from the text.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // Use more reliable model instead of gpt-5
        messages: [
          {
            role: "system",
            content: `${systemPrompt}
            
Extract the following information from tailoring orders:
- customerName: Customer's name
- outfitType: Type of clothing (boubou, kaftan, suit, dress, etc.)
- fabric: Type of fabric requested
- deliveryDate: When the customer needs it (convert relative dates like "next week" to specific dates)
- measurements: Any body measurements mentioned (in centimeters)
- notes: Additional notes or special requests

Respond with JSON in the specified format. Set confidence score (0-1) based on how clear the information is.`
          },
          {
            role: "user",
            content: text
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return OrderExtractionSchema.parse(result);
    } catch (error) {
      console.error("Error extracting order from text:", error);
      // Return low-confidence result if parsing fails
      return {
        confidence: 0.1,
      };
    }
  }

  /**
   * Extract body measurements from image
   */
  async extractMeasurementsFromImage(imageBase64: string): Promise<MeasurementExtraction> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // Use reliable vision model
        messages: [
          {
            role: "system",
            content: `You are an expert tailor who can estimate body measurements from photos. 
            Analyze the image and provide estimated measurements in centimeters.
            
            Guidelines:
            - Look for reference objects for scale (phones, doors, etc.)
            - Estimate measurements based on typical human proportions
            - Be conservative with confidence if the image quality is poor
            - Provide measurements for: chest, waist, hips, length, shoulders
            - Length refers to total body height or garment length needed
            
            Respond with JSON containing measurements and confidence (0-1).`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Please analyze this image and estimate the person's body measurements for tailoring purposes."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`
                }
              }
            ]
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1024,
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return MeasurementExtractionSchema.parse(result);
    } catch (error) {
      console.error("Error extracting measurements from image:", error);
      // Return low-confidence result if parsing fails
      return {
        measurements: {},
        confidence: 0.1,
      };
    }
  }

  /**
   * Generate SMS/WhatsApp message for order updates
   */
  async generateOrderMessage(
    orderInfo: any, 
    messageType: "confirmation" | "status_update" | "ready_for_pickup",
    language: "wolof" | "french" = "wolof"
  ): Promise<string> {
    try {
      const systemPrompt = language === "wolof"
        ? "You are an expert in Wolof language. Generate professional SMS messages for tailoring business communications."
        : "You are an expert in French language. Generate professional SMS messages for tailoring business communications.";

      const messagePrompts = {
        confirmation: language === "wolof" 
          ? `Generate a Wolof SMS confirming the order: ${orderInfo.outfitType} for ${orderInfo.customerName}. Include delivery date.`
          : `Generate a French SMS confirming the order: ${orderInfo.outfitType} for ${orderInfo.customerName}. Include delivery date.`,
        status_update: language === "wolof"
          ? `Generate a Wolof SMS updating customer about order progress: ${orderInfo.status}`
          : `Generate a French SMS updating customer about order progress: ${orderInfo.status}`,
        ready_for_pickup: language === "wolof"
          ? `Generate a Wolof SMS notifying customer that their ${orderInfo.outfitType} is ready for pickup`
          : `Generate a French SMS notifying customer that their ${orderInfo.outfitType} is ready for pickup`
      };

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: messagePrompts[messageType]
          }
        ]
      });

      return response.choices[0].message.content || "";
    } catch (error) {
      console.error("Error generating message:", error);
      throw new Error("Failed to generate message");
    }
  }

  /**
   * Translate text between Wolof and French
   */
  async translateText(text: string, fromLang: "wolof" | "french", toLang: "wolof" | "french"): Promise<string> {
    if (fromLang === toLang) return text;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are an expert translator between Wolof and French languages. Maintain the context and tone appropriate for tailoring business communications.`
          },
          {
            role: "user",
            content: `Translate this ${fromLang} text to ${toLang}: "${text}"`
          }
        ]
      });

      return response.choices[0].message.content || text;
    } catch (error) {
      console.error("Error translating text:", error);
      return text; // Return original if translation fails
    }
  }
}

export const openaiService = new OpenAIService();