
import React, { useState, useEffect, useRef } from 'react';
import { Enemy } from '../types';

interface Token {
  id: string;
  x: number;
  y: number;
  name: string;
  color: string;
  isActive: boolean;
  imageUrl?: string;
  size?: number; // 1 = 1x1, 2 = 2x2
  isEnemy?: boolean;
}

interface Props {
  worldMapUrl?: string;
  localMapUrl?: string;
  tokens: Token[];
  enemies: Enemy[];
  isLoading: boolean;
  onMove?: (x: number, y: number) => void;
  combatMode: boolean;
  activePlayerId: string;
  myCharId: string | null;
  maxMovement?: number;
}

const MapGrid: React.FC<Props> = ({ 
    worldMapUrl, 
    localMapUrl, 
    tokens, 
    enemies,
    isLoading, 
    onMove, 
    combatMode, 
    activePlayerId,
    myCharId,
    maxMovement = 5
}) => {
  const [view, setView] = useState<'world' | 'local'>('local');
  const gridSize = 14;
  
  // Drag & Drop State
  const [isDragging, setIsDragging] = useState(false);
  const [dragTokenId, setDragTokenId] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [hoveredGridPos, setHoveredGridPos] = useState<{ x: number, y: number } | null>(null);
  const [validMoves, setValidMoves] = useState<Set<string>>(new Set());

  const myToken = tokens.find(t => t.id === myCharId);
  const isMyTurn = activePlayerId === myCharId;

  // Calculate Chebyshev distance
  const getDistance = (x1: number, y1: number, x2: number, y2: number) => {
    return Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  };

  const calculateValidMoves = (token: Token) => {
      const moves = new Set<string>();
      if (!isMyTurn || !combatMode && view === 'local') return moves; // In non-combat, maybe allow freer movement? sticking to maxMove for consistency

      for (let y = 0; y < gridSize; y++) {
          for (let x = 0; x < gridSize; x++) {
              const dist = getDistance(token.x, token.y, x, y);
              
              // Basic range check
              if (dist <= maxMovement && dist > 0) {
                  // Collision check
                  const isOccupied = enemies.some(e => e.x === x && e.y === y && !e.isDead);
                  if (!isOccupied) {
                      moves.add(`${x},${y}`);
                  }
              }
          }
      }
      return moves;
  };

  const handleMouseDown = (e: React.MouseEvent, token: Token) => {
      if (view !== 'local' || token.id !== myCharId || !isMyTurn) return;
      
      e.preventDefault();
      setIsDragging(true);
      setDragTokenId(token.id);
      setCursorPos({ x: e.clientX, y: e.clientY });
      
      const valid = calculateValidMoves(token);
      setValidMoves(valid);
  };

  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (isDragging) {
              setCursorPos({ x: e.clientX, y: e.clientY });
          }
      };

      const handleMouseUp = () => {
          if (isDragging) {
              if (hoveredGridPos && dragTokenId && onMove) {
                  const key = `${hoveredGridPos.x},${hoveredGridPos.y}`;
                  if (validMoves.has(key)) {
                      onMove(hoveredGridPos.x, hoveredGridPos.y);
                  }
              }
              // Reset state
              setIsDragging(false);
              setDragTokenId(null);
              setValidMoves(new Set());
              setHoveredGridPos(null);
          }
      };

      if (isDragging) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
      }

      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
      };
  }, [isDragging, hoveredGridPos, dragTokenId, validMoves, onMove]);


  // Merge players and enemies for rendering
  const allRenderables = [
      ...tokens.map(t => ({ ...t, isEnemy: false, size: 1 })),
      ...enemies.filter(e => !e.isDead).map(e => ({ 
          id: e.id, 
          x: e.x, 
          y: e.y, 
          name: e.name, 
          color: '#ef4444', 
          isActive: false, 
          isEnemy: true,
          size: e.size,
          imageUrl: undefined
      }))
  ];

  const draggedToken = allRenderables.find(t => t.id === dragTokenId);

  return (
    <div className="flex flex-col gap-4 w-full h-full select-none">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
            <button onClick={() => setView('world')} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${view === 'world' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'}`}>Mapa Mundi</button>
            <button onClick={() => setView('local')} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${view === 'local' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                {combatMode ? 'TABLERO TÁCTICO' : 'Escena Local'}
            </button>
        </div>
        {view === 'local' && isMyTurn && (
            <div className={`text-[10px] font-black uppercase animate-pulse border px-3 py-1 rounded-full ${isDragging ? 'text-blue-400 border-blue-500/30 bg-blue-900/20' : 'text-green-400 border-green-500/30 bg-green-900/20'}`}>
                {isDragging ? 'SUELTA PARA MOVER' : `TU TURNO - RANGO: ${maxMovement} CASILLAS`}
            </div>
        )}
      </div>

      <div className={`relative flex-1 bg-slate-900 rounded-3xl border overflow-hidden shadow-2xl ${combatMode ? 'border-red-500/50 shadow-red-900/20' : 'border-white/5'}`}>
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

        {view === 'local' && (
            <div className="absolute inset-0 grid z-10 p-4" style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)`, gridTemplateRows: `repeat(${gridSize}, 1fr)` }}>
            
            {/* Grid Overlay for Interaction & Range Highlight */}
            {Array.from({ length: gridSize * gridSize }).map((_, idx) => {
                const x = idx % gridSize;
                const y = Math.floor(idx / gridSize);
                const posKey = `${x},${y}`;
                const isValidMove = validMoves.has(posKey);
                const isHovered = hoveredGridPos?.x === x && hoveredGridPos?.y === y;
                
                // Styles for grid cells
                let cellClass = "border-white/5 transition-all duration-200";
                
                if (isDragging) {
                    if (isValidMove) {
                        cellClass = "bg-green-500/20 border-green-400/30 shadow-[inset_0_0_10px_rgba(34,197,94,0.2)]";
                        if (isHovered) cellClass += " bg-green-500/40 border-green-400";
                    } else if (isHovered) {
                        cellClass = "bg-red-500/20 border-red-500/50 cursor-not-allowed";
                    } else {
                        cellClass = "bg-black/40 opacity-50"; // Dim invalid areas
                    }
                } else if (isMyTurn && !isLoading) {
                    // Subtle hover effect when not dragging but it is turn
                    cellClass += " hover:bg-white/5 hover:border-white/20";
                }

                return (
                    <div 
                        key={idx}
                        className={`border ${cellClass}`}
                        onMouseEnter={() => setHoveredGridPos({ x, y })}
                        onMouseLeave={() => setHoveredGridPos(null)}
                    />
                );
            })}

            {/* Tokens Layer */}
            {allRenderables.map(t => {
                const isBeingDragged = t.id === dragTokenId;
                const canDrag = t.id === myCharId && isMyTurn && !isLoading;

                return (
                    <div 
                        key={t.id} 
                        style={{ 
                            gridColumn: `${t.x + 1} / span ${t.size}`, 
                            gridRow: `${t.y + 1} / span ${t.size}`,
                            opacity: isBeingDragged ? 0.3 : 1 
                        }}
                        className={`flex items-center justify-center transition-all duration-500 ${t.isActive ? 'z-30' : 'z-20'}`}
                        onMouseDown={(e) => canDrag && handleMouseDown(e, t)}
                    >
                        <div 
                            className={`relative rounded-full flex items-center justify-center shadow-lg overflow-hidden bg-black
                                ${t.isEnemy 
                                    ? (t.size && t.size > 1 ? 'w-full h-full rounded-full border-[3px] border-red-600' : 'w-10 h-10 lg:w-14 lg:h-14 border-[3px] border-red-600') 
                                    : (t.isActive ? 'w-12 h-12 lg:w-16 lg:h-16 ring-4 ring-blue-500/50 border-[3px] border-blue-400' : 'w-10 h-10 lg:w-14 lg:h-14 border-[3px] border-slate-400')
                                }
                                shadow-black/80
                                ${canDrag ? 'cursor-grab hover:scale-105 active:cursor-grabbing' : ''}
                                `}
                            style={{ backgroundColor: t.imageUrl ? 'black' : t.color }}
                        >
                            {t.imageUrl ? (
                                <img src={t.imageUrl} alt={t.name} className="w-full h-full object-cover scale-100 pointer-events-none" />
                            ) : (
                                <span className={`font-black text-white ${t.size && t.size > 1 ? 'text-2xl' : 'text-[10px]'}`}>
                                    {t.name.slice(0, 2).toUpperCase()}
                                </span>
                            )}
                            
                            {/* Active/Status Effects */}
                            {t.isActive && <div className="absolute inset-0 rounded-full border border-blue-400 animate-ping opacity-50"></div>}
                        </div>
                        
                        {/* Name Label */}
                        {t.size && t.size > 1 && (
                            <div className="absolute -bottom-4 bg-black/80 px-2 py-0.5 rounded text-[8px] font-bold text-red-400 uppercase tracking-widest border border-red-900 z-40 whitespace-nowrap">
                                {t.name}
                            </div>
                        )}
                    </div>
                );
            })}
            </div>
        )}

        {/* Ghost Token following cursor */}
        {isDragging && draggedToken && (
             <div 
                className="fixed pointer-events-none z-[100] w-12 h-12 lg:w-16 lg:h-16 rounded-full border-2 border-green-400 shadow-[0_0_30px_rgba(74,222,128,0.5)] flex items-center justify-center overflow-hidden bg-black/50 backdrop-blur-sm"
                style={{ 
                    left: cursorPos.x, 
                    top: cursorPos.y,
                    transform: 'translate(-50%, -50%)'
                }}
             >
                  {draggedToken.imageUrl ? (
                      <img src={draggedToken.imageUrl} className="w-full h-full object-cover opacity-80" />
                  ) : (
                      <span className="text-white font-black text-xs">{draggedToken.name.slice(0,2)}</span>
                  )}
             </div>
        )}
      </div>
    </div>
  );
};

export default MapGrid;
