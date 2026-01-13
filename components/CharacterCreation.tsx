
import React, { useState, useEffect } from 'react';
import { Character, Genre, Attributes, Skill, Trait } from '../types';
import { UNIVERSE_CLASSES, CLASS_BASE_STATS, UNIVERSE_RACES, CLASS_ABILITIES, CLASS_RESOURCES, ADVANTAGES, DISADVANTAGES, RACE_ABILITIES, UNIVERSAL_SKILLS_DEF, GENRE_SKILLS_DEF, CLASS_SKILL_DEFAULTS } from '../constants';
import { gmService } from '../services/geminiService';

interface Props {
  onComplete: (char: Character) => void;
}

const CharacterCreation: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [charGender, setCharGender] = useState('Masculino');
  const [genre, setGenre] = useState<Genre>(Genre.FANTASY);
  const [race1, setRace1] = useState('');
  const [race2, setRace2] = useState('');
  const [isMixed, setIsMixed] = useState(false);
  const [selectedClass, setSelectedClass] = useState('');
  const [points, setPoints] = useState(15);
  const [attrs, setAttrs] = useState<Attributes>({ strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10, luck: 10 });
  const [traitPoints, setTraitPoints] = useState(0); // Balance for advantages/disadvantages
  const [selectedTraits, setSelectedTraits] = useState<Trait[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>();
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);

  useEffect(() => {
    const classes = UNIVERSE_CLASSES[genre];
    setSelectedClass(classes[0]);
    setRace1(UNIVERSE_RACES[genre][0]);
    setRace2(UNIVERSE_RACES[Genre.CYBERPUNK][0]);
  }, [genre]);

  useEffect(() => {
    if (selectedClass) {
      setAttrs({ ...CLASS_BASE_STATS[selectedClass] });
      setPoints(15);
    }
  }, [selectedClass]);

  const adjustStat = (stat: keyof Attributes, amount: number) => {
    if (amount > 0 && points <= 0) return;
    if (amount < 0 && selectedClass && attrs[stat] <= CLASS_BASE_STATS[selectedClass][stat]) return;
    setAttrs(prev => ({ ...prev, [stat]: prev[stat] + amount }));
    setPoints(prev => prev - amount);
  };

  const randomizeAttributes = () => {
    if (!selectedClass) return;
    const base = { ...CLASS_BASE_STATS[selectedClass] };
    let remaining = 15;
    const stats = Object.keys(base) as (keyof Attributes)[];
    
    // Reset to base
    const newAttrs = { ...base };
    
    // Distribute 15 points
    while (remaining > 0) {
      const randomStat = stats[Math.floor(Math.random() * stats.length)];
      newAttrs[randomStat] += 1;
      remaining -= 1;
    }
    
    setAttrs(newAttrs);
    setPoints(0);
  };

  const toggleTrait = (trait: Trait) => {
    const isSelected = selectedTraits.find(t => t.id === trait.id);
    if (isSelected) {
      setSelectedTraits(prev => prev.filter(t => t.id !== trait.id));
      setTraitPoints(prev => prev - trait.points);
    } else {
      setSelectedTraits(prev => [...prev, trait]);
      setTraitPoints(prev => prev + trait.points);
    }
  };

  const randomizeTraits = () => {
    // Select one random advantage and one random disadvantage
    const adv = ADVANTAGES[Math.floor(Math.random() * ADVANTAGES.length)];
    const dis = DISADVANTAGES[Math.floor(Math.random() * DISADVANTAGES.length)];
    setSelectedTraits([adv, dis]);
    setTraitPoints(adv.points + dis.points);
  };

  const handleGenerateAvatar = async () => {
    setIsGeneratingAvatar(true);
    const finalRace = isMixed ? `${race1}-${race2}` : race1;
    const url = await gmService.generateCharacterAvatar(selectedClass, `${genre} (${finalRace})`, charGender, name);
    setAvatarUrl(url);
    setIsGeneratingAvatar(false);
  };

  const handleFinish = async () => {
    const finalRace = isMixed ? `${race1} Híbrido ${race2}` : race1;
    
    // Generate Skills based on Genre and Class
    const availableSkills = [...UNIVERSAL_SKILLS_DEF, ...(GENRE_SKILLS_DEF[genre] || [])];
    const classDefaults = CLASS_SKILL_DEFAULTS[selectedClass] || {};

    const characterSkills: Skill[] = availableSkills.map(def => {
        const baseValue = classDefaults[def.name] || 0;
        return {
            name: def.name,
            attribute: def.attr,
            value: baseValue,
            isClassSkill: baseValue > 0
        };
    });

    const startingAbilities = [...(CLASS_ABILITIES[selectedClass] || [])];
    if (RACE_ABILITIES[race1]) startingAbilities.push(RACE_ABILITIES[race1]);

    const newChar: Character = {
      id: 'player-' + Date.now(),
      name,
      genre,
      gender: charGender,
      race: finalRace,
      class: selectedClass,
      avatarUrl,
      level: 1,
      xp: 0,
      nextLevelXp: 100,
      hp: { current: 20 + Math.floor((attrs.constitution - 10) / 2), max: 20 + Math.floor((attrs.constitution - 10) / 2) },
      sanity: { current: 100, max: 100 },
      resource: { ...(CLASS_RESOURCES[selectedClass] || { name: 'Energía', current: 100, max: 100, color: '#94a3b8' }) },
      baseAttributes: attrs,
      pointsToAllocate: 0,
      skills: characterSkills,
      abilities: startingAbilities,
      traits: selectedTraits,
      inventory: [],
      equipment: {},
      inventoryCapacity: attrs.strength * 2,
      materials: 0,
      color: '#' + Math.floor(Math.random()*16777215).toString(16),
      actionsPerTurn: 3,
      actionsRemaining: 3,
      locationId: 'nexus-start',
      x: 7, // Default center
      y: 7  // Default center
    };
    onComplete(newChar);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full bg-slate-900 border border-blue-500/30 rounded-3xl shadow-2xl p-6 sm:p-10 backdrop-blur-md">
        <h1 className="cyber-font text-2xl text-blue-400 mb-8 text-center uppercase tracking-[0.4em]">Iniciación de Avatar</h1>
        
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-widest">Nombre</label>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="ID del viajero..." className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-widest">Género</label>
                  <select value={charGender} onChange={e => setCharGender(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white">
                    <option value="Masculino">Masculino</option>
                    <option value="Femenino">Femenino</option>
                    <option value="No Binario">No Binario</option>
                    <option value="Indefinido">Indefinido</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-widest">Universo</label>
                  <select value={genre} onChange={e => setGenre(e.target.value as Genre)} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white">
                    {Object.values(Genre).map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-widest">Aptitud</label>
                  <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white">
                    {UNIVERSE_CLASSES[genre].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={isMixed} onChange={e => setIsMixed(e.target.checked)} id="mixed" className="w-4 h-4" />
                  <label htmlFor="mixed" className="text-xs text-slate-400 font-bold uppercase tracking-widest">Hibridación Racial</label>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-widest">Linaje Principal</label>
                    <select value={race1} onChange={e => setRace1(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white">
                      {UNIVERSE_RACES[genre].map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  {isMixed && (
                    <div>
                      <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-widest">Cepa Secundaria</label>
                      <select value={race2} onChange={e => setRace2(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white">
                        {Object.values(UNIVERSE_RACES).flat().map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <button disabled={!name} onClick={() => setStep(2)} className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-white font-bold transition-all shadow-lg">CALIBRAR ATRIBUTOS</button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in slide-in-from-right duration-500">
            <div className="bg-blue-900/20 p-4 rounded-2xl border border-blue-500/20 flex justify-between items-center">
              <span className="text-sm font-bold text-blue-300 uppercase tracking-widest">Puntos Restantes: {points}</span>
              <button onClick={randomizeAttributes} className="text-[10px] bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-full text-white font-bold border border-white/10 uppercase tracking-widest">Aleatorio</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(attrs) as (keyof Attributes)[]).map(key => (
                <div key={key} className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700 flex items-center justify-between">
                  <div>
                    <p className="text-[9px] uppercase text-slate-500 font-bold">{key}</p>
                    <p className="text-xl font-bold text-white">{attrs[key]}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => adjustStat(key, -1)} className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center font-bold text-xl hover:bg-red-500/20 transition-all">-</button>
                    <button onClick={() => adjustStat(key, 1)} className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center font-bold text-xl hover:bg-blue-500/20 transition-all">+</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-4 pt-4">
              <button onClick={() => setStep(1)} className="flex-1 py-4 border border-slate-700 rounded-2xl text-slate-400 font-bold">ATRÁS</button>
              <button onClick={() => setStep(3)} className="flex-2 w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-white font-bold shadow-lg shadow-blue-500/20">CONFIGURAR RASGOS</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in slide-in-from-right duration-500">
            <div className="bg-purple-900/20 p-4 rounded-2xl border border-purple-500/20 flex justify-between items-center">
              <div>
                <span className="text-sm font-bold text-purple-300 uppercase tracking-widest block">Balance de Rasgos: {traitPoints}</span>
                <span className="text-[8px] text-slate-500 uppercase font-black">Un balance de 0 es ideal.</span>
              </div>
              <button onClick={randomizeTraits} className="text-[10px] bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-full text-white font-bold border border-white/10 uppercase tracking-widest">Aleatorio</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-green-500 uppercase tracking-widest mb-2 px-1">Ventajas</h4>
                <div className="grid gap-2 overflow-y-auto max-h-60 custom-scrollbar pr-2">
                  {ADVANTAGES.map(t => (
                    <div 
                      key={t.id} 
                      onClick={() => toggleTrait(t)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedTraits.find(st => st.id === t.id) ? 'bg-green-600/20 border-green-500/50' : 'bg-slate-800/40 border-slate-700 hover:border-slate-500'}`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-white">{t.name}</span>
                        <span className="text-[9px] font-black text-green-400">+{t.points}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">{t.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-2 px-1">Desventajas</h4>
                <div className="grid gap-2 overflow-y-auto max-h-60 custom-scrollbar pr-2">
                  {DISADVANTAGES.map(t => (
                    <div 
                      key={t.id} 
                      onClick={() => toggleTrait(t)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedTraits.find(st => st.id === t.id) ? 'bg-red-600/20 border-red-500/50' : 'bg-slate-800/40 border-slate-700 hover:border-slate-500'}`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-white">{t.name}</span>
                        <span className="text-[9px] font-black text-red-400">{t.points}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">{t.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <button onClick={() => setStep(2)} className="flex-1 py-4 border border-slate-700 rounded-2xl text-slate-400 font-bold">ATRÁS</button>
              <button onClick={() => setStep(4)} className="flex-2 w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-white font-bold shadow-lg shadow-blue-500/20">ESTABLECER FORMA</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 text-center animate-in slide-in-from-bottom duration-500">
            <div className="w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-slate-950 mx-auto border-4 border-blue-500/30 overflow-hidden relative shadow-2xl flex items-center justify-center">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-3 p-8">
                  {isGeneratingAvatar ? <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full"></div> : <button onClick={handleGenerateAvatar} className="px-4 py-2 bg-blue-600/10 border border-blue-500/30 rounded-full text-[10px] font-black uppercase text-blue-400">Materializar Silueta</button>}
                </div>
              )}
            </div>
            <p className="text-[10px] text-slate-500 italic max-w-sm mx-auto uppercase tracking-tighter">Este avatar servirá como silueta para la ubicación táctica de tu equipo.</p>
            <div className="flex gap-4">
              <button onClick={() => setStep(3)} className="flex-1 py-4 border border-slate-700 rounded-2xl text-slate-400 font-bold">REINTENTAR</button>
              <button disabled={!avatarUrl} onClick={handleFinish} className="flex-2 w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-white font-bold uppercase tracking-widest shadow-xl">Confirmar Avatar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CharacterCreation;
