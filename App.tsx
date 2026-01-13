
import React, { useState, useEffect, useRef } from 'react';
import { Character, Message, GameState, Genre, Item, Equipment, Attributes, Enemy } from './types';
import { WORLD_LORE } from './constants';
import { gmService } from './services/geminiService';
import CharacterSheet from './components/CharacterSheet';
import MapGrid from './components/MapGrid';
import DiceRoller from './components/DiceRoller';
import CharacterCreation from './components/CharacterCreation';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    worldContext: WORLD_LORE,
    currentScene: 'El Nexo de las Realidades, un centro gravitacional para viajeros del multiverso.',
    history: [{ id: '1', sender: 'gm', content: 'Iniciando conexión neuronal con el Multiverso...', timestamp: Date.now() }],
    activePlayerId: '',
    isMapLoading: false,
    players: [],
    enemies: [],
    groundItems: [],
    turnOrder: [],
    currentTurnIndex: 0,
    combatMode: false
  });

  const [view, setView] = useState<'start' | 'creation' | 'game'>('start');
  const [myCharId, setMyCharId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  
  // Lore Config State
  const [showLoreConfig, setShowLoreConfig] = useState(false);
  const [tempLore, setTempLore] = useState(WORLD_LORE);
  const [lorePrompt, setLorePrompt] = useState('');
  const [isGeneratingLore, setIsGeneratingLore] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [gameState.history]);

  const handleJoin = () => {
    setView('creation');
  };

  const handleGenerateLore = async () => {
    if (!lorePrompt.trim()) return;
    setIsGeneratingLore(true);
    const newLore = await gmService.generateWorldLore(lorePrompt);
    setTempLore(newLore);
    setIsGeneratingLore(false);
  };

  const handleSaveLore = () => {
    setGameState(prev => ({ ...prev, worldContext: tempLore }));
    setShowLoreConfig(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 100KB safety limit to prevent context window overflow and ensure server stability
    if (file.size > 100 * 1024) { 
        alert("El archivo excede el límite de seguridad (100KB). Por favor optimiza tu documento.");
        e.target.value = ''; 
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        const text = event.target?.result;
        if (typeof text === 'string') {
            setTempLore(text);
        }
    };
    reader.readAsText(file);
  };

  const updateItemImage = (playerId: string, itemId: string, url: string) => {
    setGameState(prev => {
        const players = prev.players.map(p => {
            if (p.id !== playerId) return p;
            
            // Inventory
            const inventory = p.inventory.map(i => i.id === itemId ? { ...i, imageUrl: url } : i);
            
            // Equipment
            const equipment = { ...p.equipment };
            (Object.keys(equipment) as (keyof Equipment)[]).forEach(k => {
                const key = k as keyof Equipment;
                if (equipment[key]?.id === itemId) {
                    equipment[key] = { ...equipment[key]!, imageUrl: url };
                }
            });

            return { ...p, inventory, equipment };
        });
        return { ...prev, players };
    });
  };

  const updateEnemyImage = (enemyId: string, url: string) => {
      setGameState(prev => ({
          ...prev,
          enemies: prev.enemies.map(e => e.id === enemyId ? { ...e, imageUrl: url } : e)
      }));
  };

  const handleCharComplete = async (char: Character) => {
    setMyCharId(char.id);
    
    setGameState(prev => ({ 
      ...prev, 
      isMapLoading: true,
      history: [...prev.history, { id: 'sys-' + Date.now(), sender: 'system', content: `>> ${char.name} ha materializado su avatar en el sistema.`, timestamp: Date.now() }]
    }));
    
    setView('game');

    const introText = await gmService.generateIntro(char, gameState.worldContext);
    
    // Generate items (without images initially)
    const startingGear = await gmService.generateStartingGear(char, introText);
    
    const equippedChar = { ...char };
    startingGear.forEach(item => {
        let equipped = false;
        if (item.slot) {
            let slotKey: keyof Equipment | null = null;
            if (item.slot === 'weapon') slotKey = 'mainHand';
            else if (item.slot === 'offhand') slotKey = 'offHand';
            else slotKey = item.slot as keyof Equipment;

            if (slotKey && !equippedChar.equipment[slotKey]) {
                equippedChar.equipment[slotKey] = item;
                equipped = true;
            }
        }
        if (!equipped) {
            // Handle stacking logic for starting gear (unlikely but good practice)
            const existing = equippedChar.inventory.find(i => i.name === item.name && i.stackable);
            if (existing) existing.quantity += (item.quantity || 1);
            else equippedChar.inventory.push(item);
        }
    });

    // Update state with text-only items
    const updatedPlayers = [...gameState.players, equippedChar];
    const order = updatedPlayers.map(p => p.id);

    setGameState(prev => ({
        ...prev,
        players: updatedPlayers,
        turnOrder: order,
        activePlayerId: prev.activePlayerId || char.id,
        history: [...prev.history, 
            { id: 'gm-' + Date.now(), sender: 'gm', content: introText, timestamp: Date.now() },
            { id: 'sys-gear-' + Date.now(), sender: 'system', content: `>> Protocolo de Suministros: ${startingGear.length} ítems asignados.`, timestamp: Date.now() }
        ],
        currentScene: introText.slice(0, 100) + "..."
    }));

    // Trigger Image Generation for Gear in Background
    startingGear.forEach(item => {
        gmService.generateItemImage(item.name, char.genre).then(url => {
            if (url) updateItemImage(char.id, item.id, url);
        });
    });

    // Trigger Token Generation
    gmService.generateTokenImage(char.class, char.genre, char.gender, char.race, char.name).then(tokenUrl => {
        if (tokenUrl) {
            setGameState(prev => ({
                ...prev,
                players: prev.players.map(p => p.id === char.id ? { ...p, tokenUrl } : p)
            }));
        }
    });

    // Generate Maps (Using the custom world lore context if set)
    const worldPrompt = `A stylized world map based on this lore: ${gameState.worldContext.slice(0, 200)}`;
    const worldUrl = await gmService.generateMapImage(worldPrompt);
    const localUrl = await gmService.generateMapImage(introText.slice(0, 200));
    
    setGameState(prev => ({ 
      ...prev, 
      worldMapUrl: worldUrl, 
      localMapUrl: localUrl, 
      isMapLoading: false 
    }));
  };

  const advanceTurn = () => {
    setGameState(prev => {
      const nextIndex = (prev.currentTurnIndex + 1) % prev.turnOrder.length;
      return {
        ...prev,
        currentTurnIndex: nextIndex,
        activePlayerId: prev.turnOrder[nextIndex],
        players: prev.players.map(p => {
          let newRes = p.resource.current;
          if (p.class === 'Mago' || p.class === 'Netrunner') newRes = Math.min(p.resource.max, newRes + 5);
          return { ...p, actionsRemaining: p.actionsPerTurn, resource: { ...p.resource, current: newRes } };
        })
      };
    });
  };

  const calculateSpeed = (char: Character): number => {
     // Base 4 squares + 1 per 2 points of Dex > 10. Min 2.
     const dexBonus = Math.floor((char.baseAttributes.dexterity - 10) / 2);
     return Math.max(2, 4 + dexBonus);
  };

  const handleManualMove = async (x: number, y: number) => {
    if (!myCharId) return;
    const self = gameState.players.find(p => p.id === myCharId);
    if (!self) return;

    if (self.actionsRemaining <= 0) {
        alert("Sin acciones disponibles este turno.");
        return;
    }

    // Update local state first for responsiveness
    setGameState(prev => ({
        ...prev,
        players: prev.players.map(p => p.id === myCharId ? { ...p, x, y, actionsRemaining: p.actionsRemaining - 1 } : p)
    }));

    // Trigger GM Narration for the move
    const moveMsg = `[MOVIMIENTO] ${self.name} avanza a la posición ${x},${y}.`;
    await handleSend(moveMsg);
  };

  const handleSend = async (forcedText?: string) => {
    const text = forcedText || inputText;
    const myChar = gameState.players.find(p => p.id === myCharId);
    if (!text.trim() || !myChar) return;

    if (!forcedText && myChar.actionsRemaining <= 0) {
      alert("Debes pasar el turno.");
      return;
    }

    setGameState(prev => ({ 
      ...prev, 
      history: [...prev.history, { id: Date.now().toString(), sender: 'player', content: text, playerName: myChar.name, timestamp: Date.now() }],
      players: prev.players.map(p => p.id === myCharId ? { ...p, actionsRemaining: p.actionsRemaining - (forcedText?.includes("MOVIMIENTO") ? 0 : 1) } : p)
    }));
    
    setInputText('');
    setIsTyping(true);

    const gmContent = await gmService.generateGMResponse(text, gameState.worldContext, myChar, gameState.history);
    
    // Process GM Content
    let updatedPlayers = [...gameState.players];
    let updatedEnemies = [...gameState.enemies];
    let newCombatMode = gameState.combatMode;
    let battleMapTriggered = false;

    let selfIndex = updatedPlayers.findIndex(p => p.id === myCharId);
    
    if (selfIndex !== -1) {
      const self = updatedPlayers[selfIndex];
      
      // 1. COMBAT TOGGLE
      if (gmContent.includes("[COMBAT: START]")) {
          newCombatMode = true;
          battleMapTriggered = true; // Flag to generate battlemap
      }
      if (gmContent.includes("[COMBAT: END]")) {
          newCombatMode = false;
          updatedEnemies = []; // Clear enemies on combat end
      }

      // 2. ENEMY SPAWNING [ENEMY: Name|Size|HP]
      const enemyMatches = gmContent.matchAll(/\[ENEMY:\s*([^|]+)\|(\d+)\|(\d+)\]/g);
      for (const match of enemyMatches) {
          const name = match[1];
          const size = parseInt(match[2]);
          const hp = parseInt(match[3]);
          
          // Random Spawn location not on player
          let ex = Math.floor(Math.random() * 14);
          let ey = Math.floor(Math.random() * 14);
          
          const newEnemyId = 'enemy-' + Date.now() + Math.random();
          updatedEnemies.push({
              id: newEnemyId,
              name,
              size,
              hp,
              maxHp: hp,
              x: ex,
              y: ey,
              isDead: false,
              imageUrl: undefined
          });

          // Generate Token Image for Enemy
          gmService.generateEnemyToken(name).then(url => {
              if (url) updateEnemyImage(newEnemyId, url);
          });
      }

      // 3. DAMAGE & SANITY LOGIC
      if (gmContent.toLowerCase().includes("daño") || gmContent.toLowerCase().includes("herida")) {
        self.hp.current = Math.max(0, self.hp.current - 5);
      }
      if (gmContent.toLowerCase().includes("locura") || gmContent.toLowerCase().includes("horror")) {
        self.sanity.current = Math.max(0, self.sanity.current - 10);
      }
      
      // 4. XP PARSING [XP: 50]
      const xpMatch = gmContent.match(/\[XP:\s*(\d+)\]/i);
      if (xpMatch) {
          const xpAmount = parseInt(xpMatch[1]);
          let newXp = self.xp + xpAmount;
          let newLevel = self.level;
          let newNextXp = self.nextLevelXp;
          let newPoints = self.pointsToAllocate;
          let baseAttrs = { ...self.baseAttributes };
          let leveledUp = false;

          // Level Up Loop
          while (newXp >= newNextXp) {
              newXp -= newNextXp;
              newLevel++;
              newNextXp = Math.floor(newNextXp * 1.5);
              newPoints += 3; // +3 to distribute
              
              // +1 to ALL base stats automatically
              (Object.keys(baseAttrs) as (keyof Attributes)[]).forEach(k => {
                  baseAttrs[k]++;
              });
              
              leveledUp = true;
          }

          if (leveledUp) {
               // Full Heal on Level Up
               self.hp.current = self.hp.max;
               self.sanity.current = self.sanity.max;
               self.resource.current = self.resource.max;
               
               setTimeout(() => {
                   setGameState(prev => ({
                       ...prev,
                       history: [...prev.history, { id: 'sys-lvl-' + Date.now(), sender: 'system', content: `>> SUBIDA DE NIVEL DETECTADA: Nivel ${newLevel}. +3 Puntos de Atributo. Salud Restaurada.`, timestamp: Date.now() }]
                   }));
                   setShowSheet(true); // Open sheet to allocate points
               }, 1000);
          }

          self.xp = newXp;
          self.level = newLevel;
          self.nextLevelXp = newNextXp;
          self.pointsToAllocate = newPoints;
          self.baseAttributes = baseAttrs;
      }

      // 5. MOVEMENT PARSING (Fallback if GM moves player)
      const locMatch = gmContent.match(/\[LOC:\s*(\d+)[,;]\s*(\d+)\]/i);
      if (locMatch) {
          const newX = Math.min(13, Math.max(0, parseInt(locMatch[1])));
          const newY = Math.min(13, Math.max(0, parseInt(locMatch[2])));
          self.x = newX;
          self.y = newY;
      }

      // 6. FOUND ITEM LOGIC
      if (gmContent.toLowerCase().includes("encuentras") || gmContent.toLowerCase().includes("botín") || gmContent.toLowerCase().includes("loot")) {
        const newItem = await gmService.generateLootItem(gmContent.slice(0, 200), self.level);
        if (newItem) {
            const existingItem = self.inventory.find(i => i.name === newItem.name && i.stackable);
            if (existingItem) {
                existingItem.quantity += newItem.quantity;
            } else {
                self.inventory = [...self.inventory, newItem];
                gmService.generateItemImage(newItem.name, self.genre).then(url => {
                    if (url && myCharId) updateItemImage(myCharId, newItem.id, url);
                });
            }
            setTimeout(() => {
                setGameState(prev => ({
                    ...prev,
                    history: [...prev.history, { id: 'sys-loot-' + Date.now(), sender: 'system', content: `>> Botín Adquirido: ${newItem.name} (${newItem.rarity}) x${newItem.quantity}`, timestamp: Date.now() }]
                }));
            }, 500);
        }
      }
      
      updatedPlayers[selfIndex] = self;
    }

    setGameState(prev => ({ 
      ...prev, 
      history: [...prev.history, { 
          id: (Date.now() + 1).toString(), 
          sender: 'gm', 
          content: gmContent
            .replace(/\[XP:\s*\d+\]/g, '')
            .replace(/\[LOC:\s*\d+[,;]\s*\d+\]/g, '')
            .replace(/\[COMBAT: START\]/g, '')
            .replace(/\[COMBAT: END\]/g, '')
            .replace(/\[ENEMY:[^\]]+\]/g, ''),
          timestamp: Date.now() 
      }], 
      players: updatedPlayers,
      enemies: updatedEnemies,
      combatMode: newCombatMode
    }));
    setIsTyping(false);

    // Map Generation Logic
    if (battleMapTriggered) {
         // Force Battlemap generation on combat start
         setGameState(prev => ({ ...prev, isMapLoading: true }));
         const battleMapUrl = await gmService.generateBattleMap(gmContent.slice(0, 300));
         setGameState(prev => ({ ...prev, localMapUrl: battleMapUrl, isMapLoading: false }));

    } else if (!newCombatMode && (gmContent.toLowerCase().includes("llegas") || gmContent.toLowerCase().includes("entras"))) {
        // Only generate scenic map if NOT in combat mode
        const newLocal = await gmService.generateMapImage(gmContent);
        setGameState(prev => ({ ...prev, localMapUrl: newLocal }));
    }
  };

  const updateCharacter = (updated: Character) => {
    setGameState(prev => ({
      ...prev,
      players: prev.players.map(p => p.id === updated.id ? updated : p)
    }));
  };

  const tokens = gameState.players.map((p, idx) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    name: p.name,
    color: p.color,
    isActive: p.id === gameState.activePlayerId,
    imageUrl: p.tokenUrl
  }));

  if (view === 'start') {
    return (
      <div className="h-screen bg-slate-950 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-transparent to-transparent pointer-events-none"></div>
        
        {/* LORE CONFIG MODAL */}
        {showLoreConfig && (
           <div className="absolute inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
             <div className="bg-slate-900 border border-blue-500/30 rounded-3xl p-6 w-full max-w-2xl shadow-2xl animate-in zoom-in duration-200">
               <h2 className="text-xl font-bold text-blue-400 mb-4 cyber-font tracking-widest uppercase">Base de Datos del Mundo</h2>
               
               <div className="mb-4 space-y-2">
                 <label className="text-xs uppercase font-bold text-slate-500">Generar Lore con IA</label>
                 <div className="flex gap-2">
                   <input 
                     value={lorePrompt}
                     onChange={(e) => setLorePrompt(e.target.value)}
                     placeholder="Ej: Un planeta desértico gobernado por máquinas de vapor..."
                     className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                   />
                   <button 
                     onClick={handleGenerateLore}
                     disabled={isGeneratingLore || !lorePrompt}
                     className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-xl font-bold text-xs uppercase"
                   >
                     {isGeneratingLore ? 'Generando...' : 'Crear'}
                   </button>
                 </div>
               </div>

               <div className="mb-4 p-4 bg-slate-800/50 rounded-xl border border-dashed border-slate-600 group hover:border-blue-500/50 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                     <label className="text-xs uppercase font-bold text-slate-400 group-hover:text-blue-400 transition-colors">Importar Archivo (.txt, .md)</label>
                     <span className="text-[9px] font-black text-slate-600 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">MÁX 100KB</span>
                  </div>
                  <input 
                    type="file" 
                    accept=".txt,.md"
                    onChange={handleFileUpload}
                    className="block w-full text-xs text-slate-400
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-xl file:border-0
                      file:text-[10px] file:font-black file:uppercase
                      file:bg-blue-600 file:text-white
                      hover:file:bg-blue-500
                      cursor-pointer
                      transition-all
                    "
                  />
                  <p className="text-[9px] text-slate-500 mt-2 italic">El contenido del archivo reemplazará el contexto actual automáticamente.</p>
               </div>

               <div className="mb-6">
                 <label className="text-xs uppercase font-bold text-slate-500 mb-2 block">Contexto Actual</label>
                 <textarea 
                   value={tempLore}
                   onChange={(e) => setTempLore(e.target.value)}
                   className="w-full h-48 bg-slate-950 border border-slate-700 rounded-xl p-4 text-sm leading-relaxed text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                 />
               </div>

               <div className="flex justify-end gap-3">
                 <button onClick={() => setShowLoreConfig(false)} className="px-6 py-3 rounded-xl border border-slate-700 text-slate-400 font-bold hover:bg-slate-800 transition-colors">Cancelar</button>
                 <button onClick={handleSaveLore} className="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 shadow-lg transition-colors">Confirmar Mundo</button>
               </div>
             </div>
           </div>
        )}

        <div className="relative z-10 flex flex-col items-center justify-center gap-6">
          <div className="text-center">
            <h1 className="cyber-font text-6xl lg:text-8xl text-blue-400 mb-4 uppercase tracking-[0.5em] animate-pulse">MULTIVERSO</h1>
            <p className="text-slate-500 max-w-lg mb-8 horror-font text-2xl italic leading-relaxed mx-auto">Convergencia táctica inteligente.</p>
          </div>
          
          <div className="flex flex-col gap-4 w-full max-w-xs">
            <button 
                onClick={handleJoin} 
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl text-xl shadow-[0_0_40px_rgba(59,130,246,0.3)] transition-all active:scale-95 uppercase tracking-widest border border-blue-400/50 cursor-pointer"
            >
                Unirse al Ciclo
            </button>
            <button 
                onClick={() => setShowLoreConfig(true)}
                className="w-full py-3 bg-slate-900/50 hover:bg-slate-800 text-blue-300 font-bold rounded-xl text-sm transition-all border border-blue-500/20 uppercase tracking-widest backdrop-blur-sm cursor-pointer"
            >
                Configurar Mundo
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'creation') return <CharacterCreation onComplete={handleCharComplete} />;

  const myChar = gameState.players.find(p => p.id === myCharId);

  return (
    <div className="flex h-screen w-full bg-[#020617] overflow-hidden text-slate-200">
      <aside className={`fixed inset-0 z-[110] lg:relative lg:block lg:w-80 h-full p-4 border-r border-slate-800/50 bg-slate-900/40 backdrop-blur-xl transition-transform duration-300 ${showSheet ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {myChar && <CharacterSheet character={myChar} onClose={() => setShowSheet(false)} onUpdate={updateCharacter} />}
      </aside>

      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <header className={`h-16 border-b flex items-center justify-between px-8 backdrop-blur-xl z-50 transition-colors duration-500 ${gameState.combatMode ? 'bg-red-950/30 border-red-500/30' : 'bg-slate-900/60 border-white/5'}`}>
          <div className="flex items-center gap-3">
             <button onClick={() => setShowSheet(true)} className="lg:hidden p-2 text-blue-400"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="18" x2="20" y2="18"/></svg></button>
             <span className={`cyber-font font-bold tracking-widest uppercase text-xs ${gameState.combatMode ? 'text-red-500 animate-pulse' : 'text-blue-400'}`}>
                 {gameState.combatMode ? 'ALERTA DE COMBATE' : 'Mesa Virtual Activa'}
             </span>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex -space-x-2">
               {gameState.players.map(p => (
                 <div key={p.id} className={`w-8 h-8 rounded-full border-2 border-slate-950 flex items-center justify-center text-[10px] font-bold ${p.id === gameState.activePlayerId ? 'scale-110 ring-2 ring-blue-500' : 'opacity-40 grayscale'}`} style={{ backgroundColor: p.color }}>{p.name[0]}</div>
               ))}
             </div>
             {gameState.activePlayerId === myCharId && (
               <button onClick={advanceTurn} className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg">Finalizar Turno</button>
             )}
          </div>
        </header>

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 gap-4">
          <div className="flex-1 h-full flex flex-col gap-4">
            <MapGrid 
                worldMapUrl={gameState.worldMapUrl} 
                localMapUrl={gameState.localMapUrl} 
                tokens={tokens} 
                enemies={gameState.enemies}
                isLoading={gameState.isMapLoading} 
                onMove={handleManualMove}
                combatMode={gameState.combatMode}
                activePlayerId={gameState.activePlayerId}
                myCharId={myCharId}
                maxMovement={myChar ? calculateSpeed(myChar) : 0}
            />
          </div>

          <div className="lg:w-96 flex flex-col bg-slate-900/40 border border-white/5 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              {gameState.history.map(msg => (
                <div key={msg.id} className={`flex ${msg.sender === 'player' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-4 shadow-xl ${msg.sender === 'player' || msg.sender === 'system' ? 'bg-blue-600/10 border border-blue-500/30' : 'bg-slate-800 border border-slate-700'}`}>
                    <p className="text-[8px] uppercase font-black text-blue-400 mb-1 opacity-60 tracking-[0.2em]">{msg.playerName || (msg.sender === 'system' ? 'SISTEMA' : 'GM NARRADOR')}</p>
                    <p className={`text-[13px] leading-relaxed ${msg.sender === 'gm' ? 'horror-font text-xl' : msg.sender === 'system' ? 'font-mono text-green-400' : ''}`}>{msg.content}</p>
                  </div>
                </div>
              ))}
              {isTyping && <div className="text-[9px] text-slate-500 animate-pulse tracking-[0.3em] uppercase ml-2">Manifestando realidad...</div>}
              <div ref={chatEndRef} />
            </div>
            
            <div className="p-4 bg-slate-950/80 border-t border-white/5">
               <div className="flex gap-2">
                 <input 
                  type="text" 
                  value={inputText} 
                  disabled={gameState.activePlayerId !== myCharId} 
                  onChange={e => setInputText(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleSend()} 
                  placeholder={gameState.activePlayerId === myCharId ? `Acción (${myChar?.actionsRemaining || 0}/3)...` : "Esperando turno..."}
                  className="flex-1 bg-slate-900 border border-white/10 rounded-2xl px-5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-30 transition-all shadow-inner" 
                 />
                 <button onClick={() => handleSend()} disabled={gameState.activePlayerId !== myCharId} className="p-3 bg-blue-600 rounded-2xl hover:bg-blue-500 disabled:opacity-30 shadow-lg active:scale-90 transition-all">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
                 </button>
               </div>
            </div>
          </div>
        </div>
      </main>
      <DiceRoller onRoll={(n, r) => handleSend(`[DADO ${n.toUpperCase()}] Resultado: ${r}`)} />
    </div>
  );
};

export default App;
