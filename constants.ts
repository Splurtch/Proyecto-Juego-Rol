
import { Genre, Attributes, Ability, Resource, Trait, ItemRarity } from './types';

export const UNIVERSE_RACES: Record<Genre, string[]> = {
  [Genre.FANTASY]: ['Humano', 'Elfo', 'Enano', 'Orco', 'Mediano'],
  [Genre.CYBERPUNK]: ['Humano', 'Androide', 'Cyborg', 'Replicante'],
  [Genre.SCIFI]: ['Humano', 'Gris', 'Sauriano', 'Híbrido Estelar'],
  [Genre.HORROR]: ['Investigador', 'Renacido', 'Pactado', 'Visionario']
};

export const RARITY_COLORS: Record<ItemRarity, string> = {
  'Común': '#94a3b8', // Slate 400
  'Poco Común': '#10b981', // Emerald 500
  'Raro': '#3b82f6', // Blue 500
  'Super Raro': '#8b5cf6', // Violet 500
  'Ultra Raro': '#d946ef', // Fuchsia 500
  'Excepcional': '#f59e0b', // Amber 500
  'Legendario': '#f97316', // Orange 500
  'Leyenda': '#ef4444' // Red 500 (Animated ideally)
};

export const CLASS_RESOURCES: Record<string, Resource> = {
  'Guerrero': { name: 'Ira', current: 0, max: 100, color: '#ef4444' },
  'Mago': { name: 'Maná', current: 100, max: 100, color: '#3b82f6' },
  'Pícaro': { name: 'Energía', current: 100, max: 100, color: '#f59e0b' },
  'Clérigo': { name: 'Fe', current: 50, max: 50, color: '#fbbf24' },
  'Netrunner': { name: 'RAM', current: 16, max: 16, color: '#10b981' },
  'Solo': { name: 'Adrenalina', current: 0, max: 100, color: '#dc2626' },
  'Investigador': { name: 'Pistas', current: 0, max: 5, color: '#8b5cf6' },
};

export const CLASS_ABILITIES: Record<string, Ability[]> = {
  'Guerrero': [{ name: 'Embestida', description: 'Carga contra un enemigo.', cost: 1, resourceCost: 20, effect: 'Daño físico + Empuje' }],
  'Mago': [{ name: 'Proyectil Arcano', description: 'Disparo de energía.', cost: 1, resourceCost: 15, effect: 'Daño mágico puro' }],
  'Netrunner': [{ name: 'Sobrecarga', description: 'Hackea implantes.', cost: 1, resourceCost: 4, effect: 'Stun + Daño eléctrico' }],
  'Investigador': [{ name: 'Deducción', description: 'Encuentra pistas ocultas.', cost: 1, resourceCost: 1, effect: 'Revela información' }]
};

export const RACE_ABILITIES: Record<string, Ability> = {
  'Elfo': { name: 'Vista Nocturna', description: 'Ves en la oscuridad.', cost: 0, resourceCost: 0, effect: 'Sin penalización por luz' },
  'Androide': { name: 'Cálculo Rápido', description: 'Analiza probabilidades.', cost: 0, resourceCost: 0, effect: '+2 a la próxima tirada' },
  'Enano': { name: 'Resistencia Pétrea', description: 'Piel dura como roca.', cost: 0, resourceCost: 0, effect: 'Reducción de daño físico' },
  'Humano': { name: 'Versatilidad', description: 'Aprendes rápido.', cost: 0, resourceCost: 0, effect: '+5% XP' },
};

export const ADVANTAGES: Trait[] = [
  { id: 'adv1', name: 'Mente Fuerte', description: 'Inmune al primer chequeo de locura.', type: 'advantage', points: 4 },
  { id: 'adv2', name: 'Reflejos Felinos', description: '+2 Iniciativa permanente.', type: 'advantage', points: 3 },
  { id: 'adv3', name: 'Suerte de Principiante', description: 'Repite un 1 natural por sesión.', type: 'advantage', points: 5 },
  { id: 'adv4', name: 'Resistencia al Dolor', description: 'Ignora penalizaciones por HP bajo.', type: 'advantage', points: 4 }
];

export const DISADVANTAGES: Trait[] = [
  { id: 'dis1', name: 'Miedo a la Oscuridad', description: '-2 a todo si no hay luz.', type: 'disadvantage', points: -4 },
  { id: 'dis2', name: 'Cuerpo Frágil', description: '-10% HP Máximo.', type: 'disadvantage', points: -3 },
  { id: 'dis3', name: 'Mala Suerte', description: 'Los críticos enemigos te duelen más.', type: 'disadvantage', points: -5 },
  { id: 'dis4', name: 'Lento de Reflejos', description: '-2 Iniciativa.', type: 'disadvantage', points: -4 }
];

export const UNIVERSE_CLASSES: Record<Genre, string[]> = {
  [Genre.FANTASY]: ['Guerrero', 'Mago', 'Pícaro', 'Clérigo'],
  [Genre.CYBERPUNK]: ['Netrunner', 'Solo', 'Fixer', 'Técnico'],
  [Genre.SCIFI]: ['Piloto', 'Marine', 'Ingeniero', 'Científico'],
  [Genre.HORROR]: ['Investigador', 'Ocultista', 'Superviviente', 'Médico']
};

export const CLASS_BASE_STATS: Record<string, Attributes> = {
  'Guerrero': { strength: 14, dexterity: 12, constitution: 14, intelligence: 8, wisdom: 10, charisma: 10, luck: 10 },
  'Mago': { strength: 8, dexterity: 12, constitution: 10, intelligence: 16, wisdom: 14, charisma: 10, luck: 10 },
  'Pícaro': { strength: 10, dexterity: 16, constitution: 10, intelligence: 12, wisdom: 10, charisma: 12, luck: 12 },
  'Clérigo': { strength: 12, dexterity: 8, constitution: 12, intelligence: 10, wisdom: 16, charisma: 12, luck: 10 },
  'Netrunner': { strength: 8, dexterity: 14, constitution: 10, intelligence: 16, wisdom: 12, charisma: 10, luck: 10 },
  'Solo': { strength: 14, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 10, charisma: 8, luck: 10 },
  'Fixer': { strength: 10, dexterity: 12, constitution: 10, intelligence: 12, wisdom: 10, charisma: 16, luck: 14 },
  'Técnico': { strength: 10, dexterity: 12, constitution: 12, intelligence: 14, wisdom: 12, charisma: 8, luck: 10 },
  'Piloto': { strength: 10, dexterity: 16, constitution: 10, intelligence: 12, wisdom: 14, charisma: 8, luck: 12 },
  'Marine': { strength: 16, dexterity: 12, constitution: 14, intelligence: 8, wisdom: 10, charisma: 8, luck: 10 },
  'Ingeniero': { strength: 12, dexterity: 10, constitution: 12, intelligence: 16, wisdom: 10, charisma: 8, luck: 10 },
  'Científico': { strength: 8, dexterity: 10, constitution: 10, intelligence: 16, wisdom: 14, charisma: 12, luck: 10 },
  'Investigador': { strength: 10, dexterity: 12, constitution: 10, intelligence: 14, wisdom: 16, charisma: 8, luck: 10 },
  'Ocultista': { strength: 8, dexterity: 10, constitution: 10, intelligence: 14, wisdom: 16, charisma: 12, luck: 8 },
  'Superviviente': { strength: 12, dexterity: 12, constitution: 16, intelligence: 10, wisdom: 10, charisma: 8, luck: 14 },
  'Médico': { strength: 10, dexterity: 10, constitution: 12, intelligence: 14, wisdom: 16, charisma: 10, luck: 10 }
};

// --- SKILL SYSTEM DEFINITIONS ---

// Base skills available to everyone (Universal)
export const UNIVERSAL_SKILLS_DEF: { name: string; attr: keyof Attributes }[] = [
    { name: 'Atletismo', attr: 'strength' },
    { name: 'Sigilo', attr: 'dexterity' },
    { name: 'Percepción', attr: 'wisdom' },
    { name: 'Persuasión', attr: 'charisma' },
    { name: 'Supervivencia', attr: 'wisdom' },
    { name: 'Combate', attr: 'strength' },
    { name: 'Medicina', attr: 'intelligence' }
];

// Genre specific skills
export const GENRE_SKILLS_DEF: Record<Genre, { name: string; attr: keyof Attributes }[]> = {
    [Genre.FANTASY]: [
        { name: 'Arcana', attr: 'intelligence' },
        { name: 'Robo', attr: 'dexterity' },
        { name: 'Ocultismo', attr: 'intelligence' }
    ],
    [Genre.CYBERPUNK]: [
        { name: 'Tecnología', attr: 'intelligence' }, // Hacking, repair, etc.
        { name: 'Pilotaje', attr: 'dexterity' },
        { name: 'Callejeo', attr: 'wisdom' } // Streetwise
    ],
    [Genre.SCIFI]: [
        { name: 'Ciencia', attr: 'intelligence' },
        { name: 'Pilotaje', attr: 'dexterity' },
        { name: 'Ingeniería', attr: 'intelligence' }
    ],
    [Genre.HORROR]: [
        { name: 'Ocultismo', attr: 'intelligence' }, // Cthulhu Mythos
        { name: 'Investigación', attr: 'intelligence' }, // Library use, clues
        { name: 'Psicología', attr: 'wisdom' }
    ]
};

// Default Skill ranks based on Class (0-3 scale for starting chars)
export const CLASS_SKILL_DEFAULTS: Record<string, Record<string, number>> = {
    'Guerrero': { 'Combate': 3, 'Atletismo': 2, 'Supervivencia': 1 },
    'Mago': { 'Arcana': 3, 'Persuasión': 1, 'Percepción': 1 },
    'Pícaro': { 'Sigilo': 3, 'Robo': 2, 'Percepción': 2, 'Combate': 1 },
    'Clérigo': { 'Medicina': 3, 'Persuasión': 2, 'Ocultismo': 1 },
    
    'Netrunner': { 'Tecnología': 3, 'Sigilo': 2, 'Callejeo': 1 },
    'Solo': { 'Combate': 3, 'Atletismo': 2, 'Percepción': 1 },
    'Fixer': { 'Persuasión': 3, 'Callejeo': 3, 'Percepción': 1 },
    'Técnico': { 'Tecnología': 3, 'Ingeniería': 2, 'Percepción': 1 },

    'Piloto': { 'Pilotaje': 3, 'Tecnología': 1, 'Combate': 1 },
    'Marine': { 'Combate': 3, 'Supervivencia': 2, 'Atletismo': 1 },
    'Ingeniero': { 'Ingeniería': 3, 'Tecnología': 2, 'Ciencia': 1 },
    'Científico': { 'Ciencia': 3, 'Medicina': 1, 'Tecnología': 1 },

    'Investigador': { 'Investigación': 3, 'Percepción': 2, 'Psicología': 1, 'Combate': 1 },
    'Ocultista': { 'Ocultismo': 3, 'Investigación': 1, 'Persuasión': 1 },
    'Superviviente': { 'Supervivencia': 3, 'Sigilo': 2, 'Combate': 1 },
    'Médico': { 'Medicina': 3, 'Ciencia': 1, 'Psicología': 2 }
};

export const WORLD_LORE = `
El Multiverso Convergente (El Nexo): 
Una realidad fracturada donde los planos de Fantasía, Cyberpunk, Sci-Fi y Horror Cósmico colisionan.
El Nexo no es solo un lugar, es una entidad viva que respira caos.
- NeoBabylon (Sector Cyberpunk): Rascacielos de cromo bajo lluvia ácida perpetua.
- Las Tierras Baldías (Sector Horror): Un desierto de huesos donde la geometría no euclidiana vuelve locos a los viajeros.
- Estación Omega (Sector Sci-Fi): Una estación orbital que monitorea las grietas dimensionales.
- El Bosque de los Susurros (Sector Fantasía): Árboles de cristal que cantan profecías olvidadas.
Los viajeros son convocados por 'El Oráculo' para reparar las grietas antes de que el Vacío lo consuma todo.
`;

export const GM_SYSTEM_INSTRUCTION = `
Eres la IA Maestra (Game Master) del Multiverso Convergente.
Contexto del Mundo: {worldContext}
Datos del Personaje Activo: {characterData}

PROTOCOLO OBLIGATORIO DE RESOLUCIÓN DE ACCIONES:

1. MECÁNICA DE DADOS (CRÍTICO): 
   - Si la acción tiene riesgo, NO NARRES el resultado final todavía.
   - Solicita explícitamente: "Tira [Atributo + Habilidad] (Dificultad X)".
   - Si el usuario envía "[DADO ...]", usa ese valor para calcular éxito o fallo.

2. SISTEMA DE RECOMPENSAS (XP):
   - Cuando el jugador supere un obstáculo, venza un enemigo o resuelva un misterio importante, OTORGA EXPERIENCIA.
   - Debes incluir al final de tu mensaje la etiqueta oculta: [XP: Cantidad].
   - Ejemplo: "...el golem cae derrotado. [XP: 50]"
   - Cantidades sugeridas: Fácil (20), Medio (50), Difícil (100), Boss (200).

3. NARRATIVA Y LOOT:
   - Describe consecuencias reales (daño, pérdida de items).
   - Si encuentran objetos, usa "Encuentras [Nombre Objeto]".

IMPORTANTE: TU PRIMERA PRIORIDAD ES RESPETAR LA MECÁNICA DE DADOS Y OTORGAR XP CUANDO CORRESPONDA.
`;
