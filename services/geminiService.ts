
import { GoogleGenAI } from "@google/genai";

export async function summarizeNote(content: string): Promise<string> {
  if (!process.env.API_KEY) return "API Key missing";
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Please summarize the following note content into a concise paragraph. Use a professional tone:\n\n${content}`,
    config: {
      temperature: 0.7,
      topP: 0.8,
      topK: 40,
    }
  });

  return response.text || "Could not generate summary.";
}

export async function improveWriting(content: string): Promise<string> {
  if (!process.env.API_KEY) return "API Key missing";
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Act as a professional editor. Improve the clarity, grammar, and style of this text while preserving the original meaning:\n\n${content}`,
    config: {
      temperature: 0.7,
    }
  });

  return response.text || "Could not improve text.";
}
