
import React, { useState, useRef, useEffect } from 'react';

interface Props {
  onRoll: (notation: string, result: number) => void;
}

const DiceRoller: React.FC<Props> = ({ onRoll }) => {
  const [isRolling, setIsRolling] = useState(false);
  const [lastResult, setLastResult] = useState<number | null>(null);
  const [selectedDice, setSelectedDice] = useState(20);
  const [position, setPosition] = useState({ x: window.innerWidth - 280, y: window.innerHeight - 320 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<HTMLDivElement>(null);
  const offset = useRef({ x: 0, y: 0 });

  const diceTypes = [20, 12, 10, 8, 6, 4];

  const rollDice = () => {
    if (isRolling) return;
    setIsRolling(true);
    setLastResult(null);
    
    let frames = 0;
    const interval = setInterval(() => {
      setLastResult(Math.floor(Math.random() * selectedDice) + 1);
      frames++;
      if (frames > 12) {
        clearInterval(interval);
        const final = Math.floor(Math.random() * selectedDice) + 1;
        setLastResult(final);
        setIsRolling(false);
        onRoll(`d${selectedDice}`, final);
      }
    }, 60);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('select') || (e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    offset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      setPosition({
        x: Math.max(0, Math.min(window.innerWidth - 260, e.clientX - offset.current.x)),
        y: Math.max(0, Math.min(window.innerHeight - 260, e.clientY - offset.current.y))
      });
    };
    const onMouseUp = () => setIsDragging(false);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging]);

  return (
    <div 
      ref={dragRef}
      style={{ left: position.x, top: position.y }}
      className={`fixed z-[150] w-60 p-4 rounded-2xl bg-slate-900/90 backdrop-blur-2xl border-2 transition-shadow select-none ${isDragging ? 'shadow-blue-500/40 cursor-grabbing border-blue-400' : 'shadow-2xl cursor-grab border-slate-700'}`}
      onMouseDown={onMouseDown}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <select 
            value={selectedDice}
            onChange={e => setSelectedDice(Number(e.target.value))}
            className="bg-slate-800 border border-slate-700 text-white text-[10px] rounded p-1.5 focus:outline-none flex-1"
          >
            {diceTypes.map(d => <option key={d} value={d}>DADO D{d}</option>)}
          </select>
          <div className="bg-slate-950 px-2 py-1 rounded border border-slate-800 cyber-font text-blue-400 text-sm">
            {lastResult ?? '--'}
          </div>
        </div>

        <div className="h-28 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center overflow-hidden relative shadow-inner">
           <div className={`w-14 h-14 border-2 border-blue-500 rounded-lg flex items-center justify-center text-2xl font-bold bg-blue-500/10 shadow-[0_0_20px_rgba(59,130,246,0.2)] ${isRolling ? 'animate-bounce rotate-12 scale-110' : 'rotate-0'}`}>
            {lastResult || '?'}
          </div>
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-blue-500/5 to-transparent"></div>
        </div>

        <button 
          onClick={rollDice}
          disabled={isRolling}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white rounded-lg font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-900/20 transition-all active:scale-95"
        >
          {isRolling ? 'LANZANDO...' : 'Lanzar'}
        </button>
      </div>
      <div className="mt-2 text-[8px] text-center text-slate-500 uppercase tracking-tighter opacity-50">Arrastra desde cualquier borde</div>
    </div>
  );
};

export default DiceRoller;
