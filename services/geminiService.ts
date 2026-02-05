
import { GoogleGenAI, Type } from "@google/genai";
import { Vessel, AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeVesselData = async (vessel: Vessel): Promise<AnalysisResult> => {
  const prompt = `Analiza técnicamente la siguiente embarcación marítima y proporciona un informe de seguridad y recomendaciones según normativas internacionales (SOLAS/MARPOL). 
  Nombre: ${vessel.name}
  Tipo: ${vessel.type}
  Matrícula: ${vessel.registrationNumber}
  Color: ${vessel.color}
  Artículos a bordo: ${vessel.items}
  Eslora: ${vessel.length}m
  Manga: ${vessel.breadth}m
  Tonelaje: ${vessel.grossTonnage} GT`;

  // Fix: Using gemini-3-pro-preview for complex technical reasoning tasks
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING, description: "Resumen ejecutivo del estado del buque." },
          safetyScore: { type: Type.NUMBER, description: "Puntuación de seguridad de 0 a 100." },
          recommendations: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Lista de recomendaciones técnicas o legales."
          }
        },
        required: ["summary", "safetyScore", "recommendations"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const analyzeVesselImage = async (base64Image: string): Promise<string> => {
  // Fix: Using gemini-3-flash-preview for multimodal vision analysis (not gemini-2.5-flash-image which is for generation)
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: "image/jpeg" } },
        { text: "Identifica el tipo de embarcación en esta imagen, estima su tamaño y menciona cualquier anomalía visible en el casco o superestructura." }
      ]
    }
  });

  return response.text || "No se pudo analizar la imagen.";
};
