
import React, { useState } from 'react';

interface Token {
  id: string;
  x: number;
  y: number;
  name: string;
  color: string;
  isActive: boolean;
  imageUrl?: string;
}

interface Props {
  worldMapUrl?: string;
  localMapUrl?: string;
  tokens: Token[];
  isLoading: boolean;
}

const MapGrid: React.FC<Props> = ({ worldMapUrl, localMapUrl, tokens, isLoading }) => {
  const [view, setView] = useState<'world' | 'local'>('local');
  const gridSize = 14;

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      <div className="flex gap-2">
        <button onClick={() => setView('world')} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${view === 'world' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'}`}>Mapa Mundi</button>
        <button onClick={() => setView('local')} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${view === 'local' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'}`}>Escena Local</button>
      </div>

      <div className="relative flex-1 bg-slate-900 rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
        <img 
          src={view === 'world' ? worldMapUrl : localMapUrl} 
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${isLoading ? 'opacity-20' : 'opacity-60'}`} 
          alt="Map"
        />

        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full"></div>
          </div>
        )}

        <div className="absolute inset-0 grid z-10 p-4" style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)`, gridTemplateRows: `repeat(${gridSize}, 1fr)` }}>
          {tokens.map(t => (
            <div 
              key={t.id} 
              style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }}
              className={`w-full h-full flex items-center justify-center transition-all duration-500 ${t.isActive ? 'scale-125 z-20' : 'z-10'}`}
            >
              <div 
                className={`relative w-10 h-10 lg:w-14 lg:h-14 rounded-full border-2 flex items-center justify-center shadow-lg shadow-black/50 overflow-hidden bg-slate-950 ${t.isActive ? 'ring-4 ring-blue-500/50 border-blue-400' : 'border-white/30'}`}
                style={{ backgroundColor: t.imageUrl ? 'transparent' : t.color }}
              >
                {t.imageUrl ? (
                  <img src={t.imageUrl} alt={t.name} className="w-full h-full object-cover scale-110" />
                ) : (
                  <span className="text-[8px] lg:text-[10px] font-black text-white">{t.name.slice(0, 2).toUpperCase()}</span>
                )}
                
                {/* Active indicator ring animation */}
                {t.isActive && <div className="absolute inset-0 rounded-full border border-blue-400 animate-ping"></div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MapGrid;
