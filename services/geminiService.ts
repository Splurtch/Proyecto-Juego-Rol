
import { GoogleGenAI, Type } from "@google/genai";
import { GM_SYSTEM_INSTRUCTION } from "../constants";
import { Character, Message, Item } from "../types";

export class GeminiService {
  constructor() {}

  async generateWorldLore(seed: string): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `
    Actúa como un Diseñador de Mundos de Rol.
    Idea semilla del usuario: "${seed}".
    
    Tarea: Genera una descripción atmosférica y concisa (máx 100 palabras) de este mundo para usarla como contexto ("Lore") de una aventura.
    Incluye:
    1. El nombre del mundo o lugar.
    2. El conflicto principal o amenaza.
    3. Un tono distintivo (Oscuro, Épico, Misterioso, etc.).
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: prompt
        });
        return response.text || "El mundo es vasto y desconocido...";
    } catch (e) {
        console.error("Error generating lore:", e);
        return seed; // Fallback to the seed if AI fails
    }
  }

  async generateIntro(character: Character, worldContext: string): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `
    Actúa como un Narrador de Rol (GM).
    Mundo: ${worldContext}
    Personaje: ${character.name} (${character.gender} ${character.race} ${character.class}).
    
    Tarea: Escribe una introducción inmersiva (máx 150 palabras) para comenzar la aventura.
    1. Ubica al personaje en una localización específica e interesante adecuada a su clase y el género del universo.
    2. Describe el entorno inmediato, la atmósfera (detalles sensoriales) y el tono (Terror/Cyberpunk/Fantasía/SciFi).
    3. Presenta una situación inmediata o gancho narrativo que requiera acción por parte del jugador.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: prompt
        });
        return response.text || "La niebla del multiverso se disipa, revelando tu destino...";
    } catch (e) {
        console.error("Error generating intro:", e);
        return "Te despiertas en el Nexo, esperando que el mundo cargue...";
    }
  }

  async generateStartingGear(character: Character, introContext: string): Promise<Item[]> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
    Genera un "Paquete de Suministros Inicial" para un personaje de rol.
    
    Personaje: ${character.name} (${character.class} - ${character.genre}).
    Contexto Inicial: ${introContext}

    Reglas de Generación:
    1. Incluye arma principal, armadura/ropa básica y herramientas.
    2. Incluye al menos 1 CONSUMIBLE (Poción, Vendaje, etc) con effectType='heal_hp'.
    3. RAREZA: 'Común' para la mayoría, máximo 1 'Poco Común'.
    4. NO incluyas precios.
    5. TYPE: 'equipment', 'consumable' o 'material'.
    6. Slot válido: 'head', 'chest', 'legs', 'feet', 'weapon', 'offhand'. Si es consumible, sin slot.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['equipment', 'consumable', 'material', 'misc'] },
                rarity: { type: Type.STRING, enum: ['Común', 'Poco Común', 'Raro'] },
                size: { type: Type.NUMBER, description: "Size in inventory blocks (1-4)" },
                slot: { type: Type.STRING },
                stackable: { type: Type.BOOLEAN },
                quantity: { type: Type.NUMBER },
                effectType: { type: Type.STRING, enum: ['heal_hp', 'heal_sanity', 'buff'] },
                effectValue: { type: Type.NUMBER },
                modifiers: {
                    type: Type.OBJECT,
                    properties: {
                        strength: { type: Type.NUMBER },
                        dexterity: { type: Type.NUMBER },
                        constitution: { type: Type.NUMBER },
                        intelligence: { type: Type.NUMBER }
                    }
                },
                requirements: {
                    type: Type.OBJECT,
                    properties: {
                        level: { type: Type.NUMBER },
                        strength: { type: Type.NUMBER },
                        intelligence: { type: Type.NUMBER }
                    }
                }
              },
              required: ["name", "description", "size", "type", "rarity"]
            }
          }
        }
      });

      if (response.text) {
        const rawItems = JSON.parse(response.text);
        return rawItems.map((item: any) => ({
            ...item,
            id: 'start-gear-' + Math.random().toString(36).substr(2, 9),
            quantity: item.quantity || 1,
            imageUrl: undefined
        }));
      }
    } catch (e) {
      console.error("Error generating gear:", e);
    }

    return [
      { id: 'def-1', name: 'Raciones de Emergencia', description: 'Comida seca.', size: 1, type: 'consumable', rarity: 'Común', stackable: true, quantity: 3, effectType: 'heal_hp', effectValue: 5 },
      { id: 'def-2', name: 'Arma Básica', description: 'Vieja pero confiable.', size: 2, type: 'equipment', rarity: 'Común', slot: 'weapon', stackable: false, quantity: 1 }
    ];
  }

  async generateLootItem(context: string, playerLevel: number): Promise<Item | null> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `
    Genera 1 Ítem de Loot (Botín) basado en este contexto narrativo: "${context}".
    Nivel del Jugador: ${playerLevel}.

    Reglas:
    1. Determina RAREZA aleatoriamente (Común a Legendario), pero ponderada al nivel.
    2. Si es EQUIPO, asigna 'modifiers' (stats) y 'requirements' (level, stats) coherentes con la rareza.
       - Común: Sin reqs, stats bajos (+1).
       - Raro: Req lvl ${playerLevel}, stats medios (+2/3).
       - Legendario: Req lvl ${playerLevel + 2}, stats altos (+5).
    3. Si es CONSUMIBLE, asigna 'effectType' y 'effectValue'.
    4. Si es MATERIAL, 'stackable': true.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        description: { type: Type.STRING },
                        type: { type: Type.STRING, enum: ['equipment', 'consumable', 'material', 'misc'] },
                        rarity: { type: Type.STRING, enum: ['Común', 'Poco Común', 'Raro', 'Super Raro', 'Ultra Raro', 'Excepcional', 'Legendario', 'Leyenda'] },
                        size: { type: Type.NUMBER },
                        slot: { type: Type.STRING },
                        stackable: { type: Type.BOOLEAN },
                        quantity: { type: Type.NUMBER },
                        effectType: { type: Type.STRING, enum: ['heal_hp', 'heal_sanity', 'buff'] },
                        effectValue: { type: Type.NUMBER },
                        modifiers: {
                            type: Type.OBJECT,
                            properties: {
                                strength: { type: Type.NUMBER },
                                dexterity: { type: Type.NUMBER },
                                constitution: { type: Type.NUMBER },
                                intelligence: { type: Type.NUMBER },
                                wisdom: { type: Type.NUMBER },
                                charisma: { type: Type.NUMBER }
                            }
                        },
                        requirements: {
                            type: Type.OBJECT,
                            properties: {
                                level: { type: Type.NUMBER },
                                strength: { type: Type.NUMBER },
                                intelligence: { type: Type.NUMBER }
                            }
                        }
                    },
                    required: ["name", "description", "type", "rarity", "size"]
                }
            }
        });
        
        if (response.text) {
            const item = JSON.parse(response.text);
            return {
                ...item,
                id: 'loot-' + Date.now(),
                quantity: item.quantity || 1
            };
        }
    } catch (e) {
        console.error("Error generating loot:", e);
    }
    return null;
  }

  async generateGMResponse(
    userMessage: string,
    worldContext: string,
    character: Character,
    chatHistory: Message[]
  ): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Strip heavy base64 data from character object before sending to LLM
    const cleanChar = {
        ...character,
        avatarUrl: character.avatarUrl ? "Image Present" : undefined,
        tokenUrl: character.tokenUrl ? "Image Present" : undefined,
        inventory: character.inventory.map(i => ({ ...i, imageUrl: undefined })),
        equipment: Object.fromEntries(Object.entries(character.equipment).map(([k, v]) => [k, v ? { ...v, imageUrl: undefined } : undefined]))
    };
    
    const characterDataStr = JSON.stringify(cleanChar, null, 2);
    
    // Map history: Player & System -> User role, GM -> Model role
    const historyParts = chatHistory.slice(-10).map(msg => ({
      role: (msg.sender === 'player' || msg.sender === 'system') ? 'user' : 'model',
      parts: [{ text: msg.content || "..." }] // Ensure text is never empty
    }));

    const systemPrompt = GM_SYSTEM_INSTRUCTION
      .replace('{worldContext}', worldContext)
      .replace('{characterData}', characterDataStr);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: [
          ...historyParts,
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.9,
          topP: 0.95,
        }
      });

      return response.text || "La IA Master está calculando las probabilidades...";
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      return "Error de conexión con el Multiverso. Intenta tu acción de nuevo.";
    }
  }

  async generateMapImage(sceneDescription: string): Promise<string | undefined> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `A high-quality top-down cenital tactical RPG battlemap/worldmap for: ${sceneDescription}. Grid-friendly, highly detailed, atmospheric, tabletop style.`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: { aspectRatio: "16:9" }
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    } catch (error) {
      console.error("Error generating map:", error);
    }
    return undefined;
  }

  async generateBattleMap(sceneDescription: string): Promise<string | undefined> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `A perfectly top-down 2D tactical battlemap for a Tabletop RPG. 
      Subject: ${sceneDescription}. 
      Style: Digital hand-painted, grid-aligned, high contrast, suitable for a virtual tabletop. 
      Perspective: Strictly 90-degree top-down (zenithal). No isometric view.
      `;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    } catch (error) {
      console.error("Error generating battlemap:", error);
    }
    return undefined;
  }

  async generateItemImage(itemName: string, genre: string): Promise<string | undefined> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `A single high-quality RPG item icon. Item: ${itemName}. Theme: ${genre}. Dark background, isolated, detailed loot icon.`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    } catch (error) {
      console.error("Error generating item image:", error);
    }
    return undefined;
  }

  async generateCharacterAvatar(charClass: string, genre: string, gender: string, name: string): Promise<string | undefined> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `A professional D&D style character portrait. Character: ${name}, a ${gender} ${charClass} from a ${genre} universe. Highly detailed fantasy/sci-fi illustration, epic lighting, concept art style.`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    } catch (error) {
      console.error("Error generating avatar:", error);
    }
    return undefined;
  }

  async generateTokenImage(charClass: string, genre: string, gender: string, race: string, name: string): Promise<string | undefined> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      // PROMPT OPTIMIZADO PARA PEANA CENITAL
      const prompt = `
      A top-down view (zenithal) of a painted tabletop RPG miniature on a circular base (peana).
      Subject: ${name}, ${gender} ${race} ${charClass}, ${genre} style.
      Perspective: Strictly 90-degree top-down. The character's head and shoulders are visible, standing on a round base.
      Style: Realistic miniature painting style, high contrast, isolated on a solid black background.
      NO ISOMETRIC view. NO PORTRAITS. JUST THE TOKEN.
      `;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    } catch (error) {
      console.error("Error generating token:", error);
    }
    return undefined;
  }

  async generateEnemyToken(name: string): Promise<string | undefined> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      // PROMPT OPTIMIZADO PARA PEANA CENITAL DE ENEMIGO
      const prompt = `
      A top-down view (zenithal) of a painted tabletop RPG miniature on a circular base (peana).
      Subject: Enemy Monster - ${name}.
      Perspective: Strictly 90-degree top-down. The creature stands on a round base.
      Style: Realistic miniature painting style, menacing, high contrast, isolated on a solid black background.
      NO ISOMETRIC view. NO PORTRAITS. JUST THE TOKEN.
      `;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    } catch (error) {
      console.error("Error generating enemy token:", error);
    }
    return undefined;
  }
}

export const gmService = new GeminiService();
