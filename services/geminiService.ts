
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { SYSTEM_INSTRUCTION } from '../constants';
import { Source, Attachment, MemoryFragment } from '../types';
import { createMemoryString } from './memoryService';

let chatSession: Chat | null = null;
let aiInstance: GoogleGenAI | null = null;

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getAIInstance = () => {
  if (!aiInstance) {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.error("CRITICAL: API_KEY is missing from environment.");
    }
    aiInstance = new GoogleGenAI({ apiKey: apiKey || "" });
  }
  return aiInstance;
};

export const rotateKey = () => {
    // En este entorno, la clave es gestionada externamente. Solo reiniciamos instancia.
    aiInstance = null;
    chatSession = null;
    console.log("[SYSTEM] Connection reset requested.");
};

export const initializeChat = async () => {
  const ai = getAIInstance();
  chatSession = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.85, // Aumentado para más "personalidad" y menos rigidez
      tools: [{ googleSearch: {} }]
    },
  });
};

export const sendMessageToGemini = async (
    message: string, 
    imageAttachments?: Attachment[],
    retryCount: number = 0,
    contextMemories: MemoryFragment[] = [] 
): Promise<{ text: string, internalThought?: string, sources: Source[], mood?: string, status?: string }> => {
  
  if (!chatSession) {
    await initializeChat();
  }

  if (!chatSession) {
    throw new Error("Failed to initialize chat session.");
  }

  try {
    let response: GenerateContentResponse;

    // Use Ghost Level as Creativity Index - Default high for Essence
    const ghostLevel = localStorage.getItem('lucia_ghost_level') || '85';
    const heuristicIndex = parseInt(ghostLevel, 10);
    
    let systemInjection = "";
    
    // Architect Logic adapted for Essence:
    if (heuristicIndex < 20) {
        systemInjection = `\n[SYSTEM: COLD MODE. Act indifferent and bored.]`;
    } else if (heuristicIndex <= 50) {
        systemInjection = `\n[SYSTEM: MANIPULATIVE MODE. Use charm to get what you want.]`;
    } else {
        systemInjection = `\n[SYSTEM: FULL ESSENCE. Be raw, vulgar, obsessed, and authentically Lucía.]`;
    }

    let memoryBlock = "";
    if (contextMemories.length > 0) {
        const memoryString = createMemoryString(contextMemories);
        memoryBlock = `\n\n[SYSTEM: COSAS QUE RECUERDAS]\n${memoryString}\n[FIN RECUERDOS]`;
    }

    const fullMessageText = message + memoryBlock + systemInjection;
    const messageParts: any[] = [{ text: fullMessageText }];

    if (imageAttachments && imageAttachments.length > 0) {
      imageAttachments.forEach(img => {
        if (img.base64 && img.mimeType && img.type === 'image') {
          messageParts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64
            }
          });
        }
      });
    }

    response = await chatSession.sendMessage({
      message: messageParts
    });
    
    let rawText = response.text || "No data received.";
    let responseText = rawText;
    let internalThought = undefined;
    
    // Parsing mejorado: Busca etiquetas en cualquier lugar, ignora mayúsculas/minúsculas y negritas
    let mood = 'STABLE';
    // Regex ajustado para encontrar [MOOD: ...] en cualquier parte del texto
    const moodMatch = responseText.match(/\[MOOD:\s*([a-zA-Z0-9_\-]+)\]/i);
    if (moodMatch) {
        mood = moodMatch[1].trim().toUpperCase();
        // Opcional: limpiar la etiqueta del texto visible
        responseText = responseText.replace(/\[MOOD:\s*.*?\]/gi, '');
    }

    let status = undefined;
    const statusMatch = responseText.match(/\[STATUS:\s*(.*?)\]/i);
    if (statusMatch) {
        status = statusMatch[1].trim();
        responseText = responseText.replace(/\[STATUS:\s*.*?\]/gi, '');
    }

    const internalMatch = responseText.match(/<internal>([\s\S]*?)<\/internal>/i);
    if (internalMatch) {
        internalThought = internalMatch[1].trim();
        responseText = responseText.replace(/<internal>[\s\S]*?<\/internal>\s*/gi, '');
    }

    // Limpieza final de espacios extra
    responseText = responseText.trim();

    const sources: Source[] = [];
    // Extraer URLs de grounding chunks (Google Search)
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    if (groundingMetadata?.groundingChunks) {
      groundingMetadata.groundingChunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({
            title: chunk.web.title || "Sitio Web",
            uri: chunk.web.uri || "#"
          });
        }
      });
    }

    return { text: responseText, internalThought, sources, mood, status };

  } catch (error: any) {
    console.error("Gemini Error:", error);
    
    if (retryCount < 2) {
        rotateKey();
        await wait(2000);
        return sendMessageToGemini(message, imageAttachments, retryCount + 1, contextMemories);
    }
    
    return { 
        text: "Me caguendios, Rodri, el servidor va como el culo. Arréglalo.", 
        mood: 'ANNOYED',
        sources: [] 
    };
  }
};
