import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { 
  User, 
  Order, 
  VoiceRecording, 
  Measurement,
  InsertUser,
  InsertOrder
} from "@shared/schema";

// ===== USER HOOKS =====
export function useUsers() {
  return useQuery<User[]>({
    queryKey: ["/api/users"],
  });
}

export function useUser(id: string) {
  return useQuery<User>({
    queryKey: ["/api/users", id],
    enabled: !!id,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userData: InsertUser) => {
      const response = await apiRequest("POST", "/api/users", userData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
  });
}

// ===== ORDER HOOKS =====
export function useOrders(params?: { userId?: string; status?: string }) {
  return useQuery<Order[]>({
    queryKey: ["/api/orders", params || {}],
  });
}

export function useOrdersByTailor(tailorId: string) {
  return useQuery<Order[]>({
    queryKey: ["/api/orders/tailor", tailorId],
    enabled: !!tailorId,
  });
}

export function useOrder(id: string) {
  return useQuery<Order>({
    queryKey: ["/api/orders", id],
    enabled: !!id,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderData: InsertOrder) => {
      const response = await apiRequest("POST", "/api/orders", orderData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updateData }: { id: string } & Partial<Order>) => {
      const response = await apiRequest("PUT", `/api/orders/${id}`, updateData);
      return response.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders", id] });
    },
  });
}

export function useCreateOrderFromVoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ voiceRecordingId, tailorId }: { voiceRecordingId: string; tailorId: string }) => {
      const response = await apiRequest("POST", "/api/orders/from-voice", {
        voiceRecordingId,
        tailorId
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/voice/recordings"] });
    },
  });
}

// ===== VOICE PROCESSING HOOKS =====
export function useVoiceProcessing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ 
      audioBlob, 
      userId, 
      language = "wolof" 
    }: { 
      audioBlob: Blob; 
      userId: string; 
      language?: "wolof" | "french" 
    }) => {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.wav");
      formData.append("userId", userId);
      formData.append("language", language);

      const response = await fetch("/api/voice/process", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Voice processing failed: ${error}`);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    },
  });
}

export function useVoiceRecordings(userId?: string) {
  return useQuery<VoiceRecording[]>({
    queryKey: ["/api/voice/recordings", { userId }],
    enabled: !!userId,
  });
}

// ===== IMAGE PROCESSING HOOKS =====
export function useImageMeasurements() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ 
      imageFile, 
      userId, 
      orderId 
    }: { 
      imageFile: File; 
      userId: string; 
      orderId?: string 
    }) => {
      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("userId", userId);
      if (orderId) formData.append("orderId", orderId);

      const response = await fetch("/api/image/measurements", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Image processing failed: ${error}`);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/measurements"] });
    },
  });
}

// ===== MEASUREMENTS HOOKS =====
export function useMeasurements(userId?: string) {
  return useQuery<Measurement[]>({
    queryKey: ["/api/measurements", { userId }],
    enabled: !!userId,
  });
}

// ===== STATS HOOKS =====
export function useOrderStats() {
  return useQuery<{
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    urgent: number;
  }>({
    queryKey: ["/api/stats/orders"],
  });
}

// ===== MESSAGING HOOKS =====
export function useGenerateMessage() {
  return useMutation({
    mutationFn: async ({
      messageType,
      orderInfo,
      language = "wolof"
    }: {
      messageType: "confirmation" | "status_update" | "ready_for_pickup";
      orderInfo: {
        customerName: string;
        outfitType: string;
        status?: string;
      };
      language?: "wolof" | "french";
    }) => {
      const response = await apiRequest("POST", "/api/messaging/generate", {
        messageType,
        orderInfo,
        language,
      });
      return response.json();
    },
  });
}

export function useTranslateText() {
  return useMutation({
    mutationFn: async ({
      text,
      fromLang,
      toLang
    }: {
      text: string;
      fromLang: "wolof" | "french";
      toLang: "wolof" | "french";
    }) => {
      const response = await apiRequest("POST", "/api/translate", {
        text,
        fromLang,
        toLang,
      });
      return response.json();
    },
  });
}