
import React, { useState } from 'react';
import { Character, Item, Attributes, Equipment, ItemRarity } from '../types';
import { RARITY_COLORS } from '../constants';

interface Props {
  character: Character;
  onClose?: () => void;
  onUpdate?: (updated: Character) => void;
}

const CharacterSheet: React.FC<Props> = ({ character, onClose, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'stats' | 'equip' | 'backpack' | 'skills' | 'abilities'>('stats');
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  // Calculate Equipment Bonuses separately
  const getEquipmentBonuses = (): Attributes => {
    const bonuses: Attributes = { strength: 0, dexterity: 0, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0, luck: 0 };
    const equippedItems = Object.values(character.equipment).filter(Boolean) as Item[];
    equippedItems.forEach(item => {
      if (item.modifiers) {
        Object.entries(item.modifiers).forEach(([stat, val]) => {
          (bonuses as any)[stat] += (val || 0);
        });
      }
    });
    return bonuses;
  };

  const bonuses = getEquipmentBonuses();
  
  // Total stats = Base + Bonus
  const currentStats: Attributes = {
      strength: character.baseAttributes.strength + bonuses.strength,
      dexterity: character.baseAttributes.dexterity + bonuses.dexterity,
      constitution: character.baseAttributes.constitution + bonuses.constitution,
      intelligence: character.baseAttributes.intelligence + bonuses.intelligence,
      wisdom: character.baseAttributes.wisdom + bonuses.wisdom,
      charisma: character.baseAttributes.charisma + bonuses.charisma,
      luck: character.baseAttributes.luck + bonuses.luck,
  };

  const totalOccupied = character.inventory.reduce((sum, item) => sum + item.size, 0);

  // Helper to calculate attribute modifier: (Stat - 10) / 2
  const getMod = (val: number) => Math.floor((val - 10) / 2);

  const checkRequirements = (item: Item): { allowed: boolean, reason?: string } => {
    if (!item.requirements) return { allowed: true };
    if (item.requirements.level && character.level < item.requirements.level) return { allowed: false, reason: `Nivel ${item.requirements.level} Requerido` };
    if (item.requirements.strength && character.baseAttributes.strength < item.requirements.strength) return { allowed: false, reason: `Fuerza ${item.requirements.strength} Requerida` };
    if (item.requirements.intelligence && character.baseAttributes.intelligence < item.requirements.intelligence) return { allowed: false, reason: `Inteligencia ${item.requirements.intelligence} Requerida` };
    return { allowed: true };
  };

  const handleAction = (type: 'equip' | 'unequip' | 'discard' | 'recycle' | 'consume', item: Item) => {
    if (!onUpdate) return;
    
    if (type === 'consume') {
       let newHp = character.hp.current;
       let newSanity = character.sanity.current;

       if (item.effectType === 'heal_hp') newHp = Math.min(character.hp.max, newHp + (item.effectValue || 10));
       if (item.effectType === 'heal_sanity') newSanity = Math.min(character.sanity.max, newSanity + (item.effectValue || 10));

       // Reduce quantity or remove
       let newInventory = [...character.inventory];
       if (item.quantity > 1) {
          newInventory = newInventory.map(i => i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i);
       } else {
          newInventory = newInventory.filter(i => i.id !== item.id);
       }

       onUpdate({ ...character, inventory: newInventory, hp: { ...character.hp, current: newHp }, sanity: { ...character.sanity, current: newSanity } });
       setSelectedItem(null);

    } else if (type === 'equip') {
      const check = checkRequirements(item);
      if (!check.allowed) {
        alert(check.reason);
        return;
      }

      let slotKey: keyof Equipment | null = null;
      if (item.slot === 'weapon') slotKey = 'mainHand';
      else if (item.slot === 'offhand') slotKey = 'offHand';
      else slotKey = item.slot as keyof Equipment;

      if (!slotKey) return;

      const newEquipment = { ...character.equipment, [slotKey]: item };
      const newInventory = character.inventory.filter(i => i.id !== item.id);
      
      // Swap if something was equipped
      const oldItem = (character.equipment as any)[slotKey];
      if (oldItem) newInventory.push(oldItem);
      
      onUpdate({ ...character, equipment: newEquipment, inventory: newInventory });

    } else if (type === 'unequip') {
      // Find where it is equipped
      const slotEntry = Object.entries(character.equipment).find(([_, i]) => (i as Item)?.id === item.id);
      if (!slotEntry) return;
      const slot = slotEntry[0] as keyof Equipment;

      const newEquipment = { ...character.equipment };
      delete newEquipment[slot];
      
      onUpdate({ ...character, equipment: newEquipment, inventory: [...character.inventory, item] });

    } else if (type === 'discard') {
      const newInventory = character.inventory.filter(i => i.id !== item.id);
      onUpdate({ ...character, inventory: newInventory });

    } else if (type === 'recycle') {
      const success = Math.random() < 0.4;
      if (success) {
        const mats = item.materialValue || 5;
        onUpdate({ 
          ...character, 
          inventory: character.inventory.filter(i => i.id !== item.id),
          materials: character.materials + mats
        });
      } else {
        onUpdate({ ...character, inventory: character.inventory.filter(i => i.id !== item.id) });
      }
    }
    setSelectedItem(null);
  };

  const ItemPopup = ({ item, isEquipped }: { item: Item, isEquipped?: boolean }) => {
    const rarityColor = RARITY_COLORS[item.rarity] || '#94a3b8';
    
    return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in duration-200 relative overflow-hidden" style={{ borderColor: rarityColor }}>
        <div className="absolute top-0 right-0 p-2 text-[9px] uppercase font-black bg-slate-950/50 rounded-bl-xl border-l border-b border-white/10" style={{ color: rarityColor }}>
            {item.rarity}
        </div>
        
        <h4 className="text-xl font-bold text-white mb-2 pr-12">{item.name}</h4>
        {item.imageUrl && <img src={item.imageUrl} className="w-full aspect-square object-cover rounded-2xl mb-4 border border-white/10" />}
        <p className="text-slate-400 text-sm mb-4 italic">{item.description}</p>
        
        {/* STATS & MODIFIERS */}
        {(item.modifiers || item.requirements || item.effectType) && (
            <div className="mb-4 bg-slate-950/50 p-3 rounded-xl space-y-2 text-xs">
                {item.effectType && <div className="text-green-400 font-bold uppercase">Efecto: {item.effectType.replace('_', ' ')} +{item.effectValue}</div>}
                {item.modifiers && Object.entries(item.modifiers).map(([k,v]) => (
                    <div key={k} className="flex justify-between text-blue-300">
                        <span className="uppercase">{k}</span>
                        <span className="font-bold">+{v}</span>
                    </div>
                ))}
                {item.requirements && (
                    <div className="pt-2 border-t border-white/10 text-red-300">
                        <div className="font-bold uppercase mb-1">Requisitos:</div>
                        {Object.entries(item.requirements).map(([k,v]) => (
                            <div key={k} className="flex justify-between opacity-80">
                                <span className="uppercase">{k}</span>
                                <span>{v}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        )}

        <div className="flex flex-col gap-2">
          
          {item.type === 'consumable' && (
             <button onClick={() => handleAction('consume', item)} className="w-full py-3 bg-green-600 hover:bg-green-500 rounded-xl font-bold text-white shadow-lg">USAR / BEBER</button>
          )}

          {!isEquipped && item.type === 'equipment' && (
            <button 
              disabled={totalOccupied >= character.inventoryCapacity}
              onClick={() => handleAction('equip', item)} 
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold disabled:opacity-50 text-white shadow-lg"
            >EQUIPAR</button>
          )}

          {isEquipped && (
            <button 
                onClick={() => {
                   if (totalOccupied + item.size > character.inventoryCapacity) {
                     alert("No hay espacio en la mochila para desequipar esto.");
                     return;
                   }
                   handleAction('unequip', item);
                }} 
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 border border-red-500/30 text-red-400 rounded-xl font-bold shadow-lg"
            >DESEQUIPAR</button>
          )}

          {!isEquipped && (
            <>
              <button onClick={() => handleAction('recycle', item)} className="w-full py-3 bg-green-900/20 text-green-400 border border-green-500/20 rounded-xl font-bold hover:bg-green-900/30">RECICLAR</button>
              <button onClick={() => handleAction('discard', item)} className="w-full py-3 bg-red-900/20 text-red-400 border border-red-500/20 rounded-xl font-bold hover:bg-red-900/30">DESECHAR</button>
            </>
          )}
          
          <button onClick={() => setSelectedItem(null)} className="w-full py-3 bg-slate-800 rounded-xl font-bold mt-2 hover:bg-slate-700 text-slate-300">CERRAR</button>
        </div>
      </div>
    </div>
  )};

  const StatBar = ({ label, current, max, color }: { label: string, current: number, max: number, color: string }) => (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
        <span>{label}</span>
        <span>{current} / {max}</span>
      </div>
      <div className="h-2 w-full bg-slate-950 rounded-full border border-white/5 overflow-hidden">
        <div 
          className="h-full transition-all duration-500" 
          style={{ width: `${Math.min(100, (current / max) * 100)}%`, backgroundColor: color }} 
        />
      </div>
    </div>
  );

  const EquipmentSlot = ({ slot, label }: { slot: keyof Equipment, label: string }) => {
    const item = character.equipment[slot];
    const borderColor = item ? RARITY_COLORS[item.rarity] : 'border-slate-800';
    return (
      <div 
        onClick={() => item && setSelectedItem(item)}
        className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-all ${item ? 'bg-slate-900/80' : 'bg-slate-900/50 border-dashed hover:border-slate-700'}`}
        style={{ borderColor: item ? borderColor : undefined }}
      >
        {item?.imageUrl ? (
          <img src={item.imageUrl} className="w-full h-full object-cover rounded-md" />
        ) : (
          <span className="text-[6px] text-slate-600 uppercase font-black text-center">{label}</span>
        )}
      </div>
    );
  };

  return (
    <div className="bg-slate-900/95 backdrop-blur-xl p-4 rounded-3xl border border-blue-500/30 h-full flex flex-col shadow-2xl relative overflow-hidden">
      {selectedItem && <ItemPopup item={selectedItem} isEquipped={Object.values(character.equipment).some(i => (i as Item)?.id === selectedItem.id)} />}
      
      <div className="flex items-center gap-3 mb-4">
        <img src={character.avatarUrl} className="w-16 h-16 rounded-full border-2 border-blue-500/50 object-cover" />
        <div className="flex-1 overflow-hidden">
          <h3 className="text-lg font-bold truncate text-blue-100 leading-none mb-1">{character.name}</h3>
          <p className="text-[9px] uppercase font-black text-slate-500 mb-2">{character.race} • {character.class} • Lvl {character.level}</p>
          
          {/* XP BAR */}
          <div className="relative w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
             <div className="absolute inset-0 bg-yellow-500/10"></div>
             <div className="h-full bg-yellow-500 transition-all duration-700" style={{ width: `${Math.min(100, (character.xp / character.nextLevelXp) * 100)}%` }}></div>
          </div>
          <div className="flex justify-between text-[8px] text-yellow-500/60 font-mono mt-0.5">
             <span>XP</span>
             <span>{character.xp} / {character.nextLevelXp}</span>
          </div>

        </div>
        {onClose && (
            <button onClick={onClose} className="lg:hidden p-2 text-slate-500"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        )}
      </div>

      <div className="grid grid-cols-5 gap-1 mb-4 bg-slate-950 p-1 rounded-xl">
        {['stats', 'equip', 'backpack', 'skills', 'abilities'].map(t => (
          <button key={t} onClick={() => setActiveTab(t as any)} className={`py-2 rounded-lg text-[7px] font-black uppercase transition-all ${activeTab === t ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
            {t === 'skills' ? 'HABIL.' : t.slice(0,4)}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="space-y-4 bg-slate-800/40 p-3 rounded-2xl border border-white/5">
              <StatBar label="Vitalidad" current={character.hp.current} max={character.hp.max} color="#ef4444" />
              <StatBar label="Cordura" current={character.sanity.current} max={character.sanity.max} color="#a855f7" />
              <StatBar label={character.resource.name} current={character.resource.current} max={character.resource.max} color={character.resource.color} />
            </div>

            {character.pointsToAllocate > 0 && (
                <div className="bg-yellow-500/20 border border-yellow-500/50 p-2 rounded-xl text-center mb-2">
                    <p className="text-[10px] uppercase font-black text-yellow-400 animate-pulse">
                        {character.pointsToAllocate} Puntos Disponibles
                    </p>
                </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {Object.entries(currentStats).map(([attr, totalVal]) => {
                const baseVal = character.baseAttributes[attr as keyof Attributes];
                const bonusVal = bonuses[attr as keyof Attributes];

                return (
                <div key={attr} className="bg-slate-800/50 p-2 rounded-xl text-center border border-slate-700 relative group">
                  <p className="text-[8px] uppercase text-slate-500">{attr}</p>
                  
                  {/* Total Value */}
                  <p className="text-xl font-bold">{totalVal}</p>
                  
                  {/* Modifier Calculation based on TOTAL */}
                  <p className="text-[10px] text-blue-400 mb-1">{getMod(totalVal) >= 0 ? `+${getMod(totalVal)}` : getMod(totalVal)}</p>
                  
                  {/* Detailed Breakdown: Base + Bonus */}
                  <div className="flex justify-center gap-2 text-[9px] font-mono border-t border-white/5 pt-1">
                      <span className="text-slate-400" title="Base">{baseVal}</span>
                      {bonusVal > 0 && (
                          <span className="text-red-500 font-bold" title="Equipo">+{bonusVal}</span>
                      )}
                  </div>

                  {character.pointsToAllocate > 0 && (
                    <button 
                      onClick={() => onUpdate?.({...character, pointsToAllocate: character.pointsToAllocate - 1, baseAttributes: {...character.baseAttributes, [attr]: character.baseAttributes[attr as keyof Attributes] + 1}})}
                      className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-500 text-black rounded-lg text-sm flex items-center justify-center font-black shadow-lg hover:bg-yellow-400 transition-colors z-10"
                    >+</button>
                  )}
                </div>
              )})}
            </div>

            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Rasgos del Viajero</h4>
              <div className="grid gap-2">
                {character.traits.map(t => (
                  <div key={t.id} className={`p-2 rounded-lg border ${t.type === 'advantage' ? 'bg-green-950/20 border-green-500/30' : 'bg-red-950/20 border-red-500/30'}`}>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className={`text-[10px] font-bold ${t.type === 'advantage' ? 'text-green-400' : 'text-red-400'}`}>{t.name}</span>
                      <span className="text-[8px] font-black opacity-50 uppercase">{t.type}</span>
                    </div>
                    <p className="text-[9px] text-slate-400 leading-tight">{t.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'equip' && (
          <div className="relative aspect-[3/4] flex items-center justify-center">
            {character.avatarUrl && <img src={character.avatarUrl} className="absolute inset-0 w-full h-full object-cover opacity-20 mask-gradient rounded-3xl" />}
            
            <div className="grid grid-cols-3 gap-x-12 gap-y-4 z-10">
              <div className="flex flex-col gap-2 items-center">
                <EquipmentSlot slot="earrings" label="Pend." />
                <EquipmentSlot slot="necklaces" label="Collar" />
                <EquipmentSlot slot="shoulders" label="Hombro" />
                <EquipmentSlot slot="mainHand" label="Arma" />
                <EquipmentSlot slot="rings" label="Anillo" />
              </div>
              <div className="flex flex-col gap-2 items-center pt-4">
                <EquipmentSlot slot="head" label="Cabeza" />
                <EquipmentSlot slot="chest" label="Pecho" />
                <EquipmentSlot slot="belt" label="Cinto" />
                <EquipmentSlot slot="legs" label="Pierna" />
                <EquipmentSlot slot="feet" label="Pies" />
              </div>
              <div className="flex flex-col gap-2 items-center">
                <EquipmentSlot slot="bracelets" label="Puls." />
                <EquipmentSlot slot="arms" label="Brazo" />
                <EquipmentSlot slot="hands" label="Mano" />
                <EquipmentSlot slot="offHand" label="Extra" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'backpack' && (
          <div className="space-y-4">
            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
              <span>Mochila</span>
              <span className={totalOccupied > character.inventoryCapacity ? 'text-red-500' : 'text-blue-400'}>{totalOccupied} / {character.inventoryCapacity} blq.</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {character.inventory.map(item => (
                <div key={item.id} onClick={() => setSelectedItem(item)} className="bg-slate-800 p-2 rounded-xl border cursor-pointer transition-colors relative" style={{ borderColor: RARITY_COLORS[item.rarity] || '#334155' }}>
                  
                  {item.quantity > 1 && (
                      <div className="absolute -top-1 -right-1 bg-slate-950 text-white text-[9px] font-black px-1.5 py-0.5 rounded border border-slate-700">x{item.quantity}</div>
                  )}
                  
                  <div className="w-full aspect-square bg-slate-900 rounded-lg mb-1 overflow-hidden border border-white/5">
                    {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs">IMG</div>}
                  </div>
                  <p className="text-[9px] font-bold text-center truncate">{item.name}</p>
                  <p className="text-[7px] text-slate-500 text-center uppercase">{item.size} blq. • {item.rarity}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'abilities' && (
          <div className="space-y-2">
            {character.abilities.map(a => (
              <div key={a.name} className="p-3 bg-slate-800 rounded-xl border border-slate-700 group cursor-pointer hover:border-blue-500/50 transition-all">
                <div className="flex justify-between items-center mb-1">
                  <h5 className="text-xs font-bold text-blue-400">{a.name}</h5>
                  <span className="text-[8px] bg-slate-900 px-1.5 py-0.5 rounded text-slate-400">{a.resourceCost} {character.resource.name}</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">{a.description}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="space-y-2">
            <div className="grid grid-cols-4 text-[8px] text-slate-500 font-black uppercase tracking-widest px-2 mb-1">
               <span className="col-span-2">Habilidad</span>
               <span className="text-center">Attr / Rank</span>
               <span className="text-right">Total</span>
            </div>
            {character.skills.map(s => {
              const attrMod = getMod(currentStats[s.attribute]);
              const total = attrMod + s.value;
              return (
              <div key={s.name} className={`p-3 rounded-xl border flex items-center justify-between ${s.isClassSkill ? 'bg-blue-900/20 border-blue-500/30' : 'bg-slate-800 border-slate-700'}`}>
                <div className="col-span-2">
                  <div className="text-xs font-bold text-white">{s.name}</div>
                  <div className="text-[8px] text-slate-500 uppercase font-black">{s.attribute.slice(0,3)}</div>
                </div>
                <div className="flex flex-col items-center">
                    <div className="text-[9px] text-slate-400 font-mono">
                        <span className={attrMod >= 0 ? "text-green-400" : "text-red-400"}>{attrMod >= 0 ? `+${attrMod}` : attrMod}</span>
                        <span className="text-slate-600 mx-1">/</span>
                        <span className="text-blue-400">{s.value}</span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xl font-bold text-white">{total >= 0 ? `+${total}` : total}</span>
                    <button className="w-6 h-6 rounded-full bg-slate-700 hover:bg-blue-600 flex items-center justify-center transition-colors shadow-lg" title="Tirar dado">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20.91 8.84 8.56 2.23a1.93 1.93 0 0 0-1.81 0l-4.54 2.45a2 2 0 0 0 3.5l4.54 2.44a2 2 0 0 0 1.81 0l4.55-2.45a2 2 0 0 0 0-3.5Z"/><path d="M5.4 6.7 17.8 13.3a2 2 0 0 1 .9 2.7l-4.5 8.1a2 2 0 0 1-2.7.9l-8.1-4.5a2 2 0 0 1-.9-2.7l4.5-8.1"/></svg>
                    </button>
                </div>
              </div>
            )})}
          </div>
        )}
      </div>
    </div>
  );
};

export default CharacterSheet;
