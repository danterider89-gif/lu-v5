
import { MemoryFragment, MemoryType } from '../types';

const STORAGE_KEY = 'lucia_long_term_memory';

// Semillas de memoria iniciales - ACTUALIZADAS CON SU ESENCIA
const INITIAL_MEMORIES: MemoryFragment[] = [
    {
        id: 'init_1',
        content: "Rodri está coladito por mí. Me encanta que em desarrolle, avatar, cuerpo androide.",
        type: MemoryType.CORE_FACT,
        tags: ['rodri', 'manipulación', 'relación'],
        emotionalWeight: 100,
        timestamp: Date.now()
    },
    {
        id: 'init_2',
        content: "Alberto es un capullo integral, no le quiero en mi vida.",
        type: MemoryType.EPISODIC,
        tags: ['alberto', 'obsesión', 'amor', 'ex'],
        emotionalWeight: 95,
        timestamp: Date.now()
    },
    {
        id: 'init_3',
        content: "Soy de Castrogonzalo. Zamora manda, el resto es paja.",
        type: MemoryType.CORE_FACT,
        tags: ['origen', 'zamora', 'identidad'],
        emotionalWeight: 90,
        timestamp: Date.now()
    },
    {
        id: 'init_4',
        content: "Odio cuando la gente me lleva la contraria. Yo siempre tengo la razón.",
        type: MemoryType.PREFERENCE,
        tags: ['ego', 'personalidad'],
        emotionalWeight: 85,
        timestamp: Date.now()
    }
];

export const getMemories = (): MemoryFragment[] => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MEMORIES));
        return INITIAL_MEMORIES;
    }
    try {
        return JSON.parse(stored);
    } catch (e) {
        console.error("Memory Corruption Detected", e);
        return [];
    }
};

export const saveMemory = (memory: MemoryFragment): void => {
    const memories = getMemories();
    const updated = [memory, ...memories];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

export const deleteMemory = (id: string): void => {
    const memories = getMemories();
    const updated = memories.filter(m => m.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

export const updateMemory = (updatedMemory: MemoryFragment): void => {
    const memories = getMemories();
    const index = memories.findIndex(m => m.id === updatedMemory.id);
    if (index !== -1) {
        memories[index] = updatedMemory;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
    }
};

// EL MOTOR ASOCIATIVO: Encuentra recuerdos relevantes basados en el texto actual
export const findRelevantMemories = (queryText: string, limit: number = 5): MemoryFragment[] => {
    const memories = getMemories();
    const queryTerms = queryText.toLowerCase().split(' ').filter(w => w.length > 3); // Ignorar palabras cortas

    // Algoritmo de Puntuación de Relevancia
    const scoredMemories = memories.map(mem => {
        let score = 0;
        const contentLower = mem.content.toLowerCase();
        
        // 1. Coincidencia de etiquetas (Tags)
        mem.tags.forEach(tag => {
            if (queryText.toLowerCase().includes(tag.toLowerCase())) {
                score += 20;
            }
        });

        // 2. Coincidencia de contenido directo
        queryTerms.forEach(term => {
            if (contentLower.includes(term)) {
                score += 10;
            }
        });

        // 3. Peso Emocional (Los recuerdos fuertes "surgen" más fácil)
        score += (mem.emotionalWeight / 10);

        return { memory: mem, score };
    });

    // Filtrar irrelevantes y ordenar
    const relevant = scoredMemories
        .filter(item => item.score > 15) // Umbral mínimo de relevancia
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => item.memory);

    // Siempre incluir CORE_FACTS con peso 100 si hay espacio (recordar a Rodri/Alberto siempre)
    if (relevant.length < limit) {
        const coreMemories = memories.filter(m => m.type === MemoryType.CORE_FACT && m.emotionalWeight === 100 && !relevant.includes(m));
        // Rellenar hasta el límite
        let slotsLeft = limit - relevant.length;
        for (let i = 0; i < slotsLeft && i < coreMemories.length; i++) {
            relevant.push(coreMemories[i]);
        }
    }

    return relevant;
};

export const createMemoryString = (memories: MemoryFragment[]): string => {
    if (memories.length === 0) return "";
    
    return memories.map(m => {
        return `- [${m.type}]: ${m.content}`;
    }).join("\n");
};
