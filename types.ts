
export enum Genre {
  FANTASY = 'Fantasy',
  CYBERPUNK = 'Cyberpunk',
  SCIFI = 'Sci-Fi',
  HORROR = 'Horror'
}

export type ItemRarity = 'Común' | 'Poco Común' | 'Raro' | 'Super Raro' | 'Ultra Raro' | 'Excepcional' | 'Legendario' | 'Leyenda';

export type ItemType = 'equipment' | 'consumable' | 'material' | 'misc';

export interface Attributes {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  luck: number;
}

export interface Ability {
  name: string;
  description: string;
  cost: number; // Action cost
  resourceCost: number; // Mana/Rage cost
  effect: string;
}

export interface Skill {
  name: string;
  attribute: keyof Attributes;
  value: number; // Ranks trained
  isClassSkill: boolean; // If it came from the class definition
}

export interface Trait {
  id: string;
  name: string;
  description: string;
  type: 'advantage' | 'disadvantage';
  points: number; // Cost for advantages, grant for disadvantages
}

export interface Item {
  id: string;
  name: string;
  description: string;
  type: ItemType;
  rarity: ItemRarity;
  size: number; // Blocks occupied
  stackable: boolean;
  quantity: number;
  
  // Equipment specifics
  slot?: 'head' | 'chest' | 'shoulders' | 'belt' | 'hands' | 'arms' | 'bracelets' | 'rings' | 'earrings' | 'necklaces' | 'legs' | 'feet' | 'weapon' | 'offhand';
  modifiers?: Partial<Attributes>; // Stat boosts
  requirements?: {
    level?: number;
    strength?: number;
    dexterity?: number;
    intelligence?: number;
    // ... add others if needed
  };

  // Consumable specifics
  effectType?: 'heal_hp' | 'heal_sanity' | 'buff';
  effectValue?: number; // Amount healed or buffed

  imageUrl?: string;
  materialValue?: number;
}

export interface Equipment {
  head?: Item;
  chest?: Item;
  shoulders?: Item;
  belt?: Item;
  hands?: Item;
  arms?: Item;
  bracelets?: Item;
  rings?: Item;
  earrings?: Item;
  necklaces?: Item;
  legs?: Item;
  feet?: Item;
  mainHand?: Item;
  offHand?: Item;
}

export interface Resource {
  name: string; // Mana, Ira, Energía, Concentración
  current: number;
  max: number;
  color: string;
}

export interface Character {
  id: string;
  name: string;
  genre: Genre;
  gender: string;
  race: string;
  class: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  avatarUrl?: string;
  tokenUrl?: string;
  hp: { current: number; max: number };
  sanity: { current: number; max: number };
  resource: Resource;
  baseAttributes: Attributes;
  pointsToAllocate: number;
  skills: Skill[];
  abilities: Ability[];
  traits: Trait[];
  inventory: Item[];
  equipment: Equipment;
  inventoryCapacity: number;
  materials: number;
  color: string;
  actionsPerTurn: number;
  actionsRemaining: number;
  locationId: string;
  x: number; // Grid X coordinate (0-13)
  y: number; // Grid Y coordinate (0-13)
}

export interface Enemy {
  id: string;
  name: string;
  x: number;
  y: number;
  size: number; // 1 = 1x1, 2 = 2x2, etc.
  hp: number;
  maxHp: number;
  isDead: boolean;
  imageUrl?: string;
}

export interface Message {
  id: string;
  sender: 'player' | 'gm' | 'system';
  content: string;
  timestamp: number;
  playerName?: string;
}

export interface GameState {
  worldContext: string;
  currentScene: string;
  history: Message[];
  activePlayerId: string;
  worldMapUrl?: string;
  localMapUrl?: string;
  isMapLoading: boolean;
  players: Character[];
  enemies: Enemy[];
  groundItems: (Item & { locationId: string; x: number; y: number })[];
  turnOrder: string[];
  currentTurnIndex: number;
  combatMode: boolean;
}
