
import React, { useEffect, useState } from 'react';
import { MemoryFragment, MemoryType } from '../types';
import { getMemories, saveMemory, deleteMemory } from '../services/memoryService';

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState({
      logic: 'OPTIMAL',
      stability: '100%',
      coherence: 'SYNCED',
      color: 'text-lucia-primary'
  });

  const [ghostLevel, setGhostLevel] = useState<number>(() => {
      const saved = localStorage.getItem('lucia_ghost_level');
      return saved ? parseInt(saved, 10) : 33; 
  });

  // Memory State
  const [memories, setMemories] = useState<MemoryFragment[]>([]);
  const [newMemoryText, setNewMemoryText] = useState('');
  const [newMemoryType, setNewMemoryType] = useState<MemoryType>(MemoryType.CORE_FACT);
  const [newMemoryTags, setNewMemoryTags] = useState('');

  useEffect(() => {
      loadMemories();
      const interval = setInterval(() => {
         // Simulate slight fluctuations in metrics
         setMetrics(prev => ({
             ...prev,
             stability: (98 + Math.random() * 2).toFixed(1) + '%'
         }));
      }, 3000);
      return () => clearInterval(interval);
  }, []);

  const loadMemories = () => {
      setMemories(getMemories());
  };

  const handleGhostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value, 10);
      setGhostLevel(val);
      localStorage.setItem('lucia_ghost_level', val.toString());
  };

  const handleAddMemory = () => {
      if (!newMemoryText.trim()) return;
      
      const newMem: MemoryFragment = {
          id: `mem_${Date.now()}`,
          content: newMemoryText,
          type: newMemoryType,
          tags: newMemoryTags.split(',').map(t => t.trim()).filter(t => t),
          emotionalWeight: 80, 
          timestamp: Date.now()
      };
      
      saveMemory(newMem);
      setNewMemoryText('');
      setNewMemoryTags('');
      loadMemories();
  };

  const handleDeleteMemory = (id: string) => {
      if (window.confirm("Confirm deletion of data block?")) {
          deleteMemory(id);
          loadMemories();
      }
  };

  const getHeuristicMode = () => {
      if (ghostLevel < 20) return { text: 'STRICT LOGIC (SAFE)', color: 'text-slate-400', barColor: 'bg-slate-500' };
      if (ghostLevel <= 40) return { text: 'BALANCED (ARCHITECT)', color: 'text-lucia-primary', barColor: 'bg-lucia-primary' };
      if (ghostLevel < 70) return { text: 'CREATIVE (HIGH)', color: 'text-lucia-warning', barColor: 'bg-lucia-warning' };
      return { text: 'UNSTABLE (EXPERIMENTAL)', color: 'text-red-500', barColor: 'bg-red-500' };
  };

  const getMemoryColor = (type: MemoryType) => {
      switch(type) {
          case MemoryType.CORE_FACT: return 'border-lucia-primary text-lucia-primary';
          case MemoryType.PREFERENCE: return 'border-lucia-warning text-lucia-warning';
          case MemoryType.EPISODIC: return 'border-slate-400 text-slate-300';
          case MemoryType.CONCEPT: return 'border-lucia-success text-lucia-success';
          default: return 'border-gray-500 text-gray-500';
      }
  };

  const mode = getHeuristicMode();

  return (
    <div className="p-6 md:p-10 h-full overflow-y-auto animate-fadeIn bg-lucia-black/90">
      
      {/* HEADER */}
      <div className="mb-8 flex items-end justify-between border-b border-slate-800 pb-4">
        <div>
            <h2 className="text-2xl font-mono font-bold text-white mb-1">
            <span className="text-lucia-primary">./</span> SYSTEM_DIAGNOSTICS
            </h2>
            <p className="text-slate-500 font-mono text-xs">
            Architecture Integrity & Knowledge Graph
            </p>
        </div>
        <div className="hidden md:block text-right">
             <div className="text-[10px] font-mono text-lucia-success">ALL SYSTEMS NOMINAL</div>
             <div className="text-[10px] font-mono text-slate-600">ID: ARCHITECT_V3</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* LEFT COLUMN: Controls & Metrics */}
          <div className="space-y-6">
              
              {/* HEURISTICS CONTROL */}
              <div className="bg-slate-900/30 border border-slate-700 p-6 relative backdrop-blur-sm">
                  <div className="absolute top-0 left-0 w-1 h-full bg-lucia-primary opacity-50" />
                  
                  <div className="flex justify-between items-start mb-6">
                      <div>
                          <h3 className="text-sm font-bold text-white mb-1 font-mono uppercase">
                              Heuristic Creativity
                          </h3>
                          <p className="text-[10px] text-slate-400 font-mono">
                              Controls the balance between strict logic and creative association.
                          </p>
                      </div>
                      <div className={`text-right font-mono text-[10px] border px-2 py-1 ${mode.color} border-current`}>
                          {mode.text}
                      </div>
                  </div>
                  
                  {/* Slider */}
                  <div className="relative h-8 flex items-center mb-2">
                      <div className="w-full h-1 bg-slate-800">
                           <div 
                              className={`h-full transition-all duration-300 ${mode.barColor}`} 
                              style={{ width: `${ghostLevel}%` }}
                           />
                      </div>
                      <input 
                          type="range" 
                          min="0" 
                          max="100" 
                          value={ghostLevel} 
                          onChange={handleGhostChange}
                          className="absolute w-full h-full opacity-0 cursor-pointer z-20"
                      />
                      <div 
                          className="absolute top-1/2 w-3 h-3 bg-white transform -translate-y-1/2 -translate-x-1/2 pointer-events-none"
                          style={{ left: `${ghostLevel}%` }}
                      ></div>
                  </div>
              </div>

              {/* METRICS GRID */}
              <div className="grid grid-cols-3 gap-3 font-mono">
                   <div className="bg-slate-900/50 border border-slate-800 p-3 text-center">
                      <h4 className="text-[9px] text-slate-500 uppercase mb-1">Logic Core</h4>
                      <p className="text-sm font-bold text-lucia-primary">{metrics.logic}</p>
                   </div>
                   <div className="bg-slate-900/50 border border-slate-800 p-3 text-center">
                      <h4 className="text-[9px] text-slate-500 uppercase mb-1">Integrity</h4>
                      <p className="text-sm font-bold text-lucia-success">{metrics.stability}</p>
                   </div>
                   <div className="bg-slate-900/50 border border-slate-800 p-3 text-center">
                      <h4 className="text-[9px] text-slate-500 uppercase mb-1">Data Points</h4>
                      <p className="text-sm font-bold text-white">{memories.length}</p>
                   </div>
              </div>
          </div>

          {/* RIGHT COLUMN: Knowledge Base */}
          <div className="bg-slate-900/20 border border-slate-800 flex flex-col h-[500px]">
              <div className="p-3 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
                  <h3 className="font-mono text-xs text-white font-bold uppercase">
                      {" >> "} KNOWLEDGE_BASE (LTM)
                  </h3>
                  <span className="text-[9px] text-lucia-primary font-mono animate-pulse">R/W ACTIVE</span>
              </div>

              {/* Add Memory Form */}
              <div className="p-3 border-b border-slate-800 space-y-2">
                  <div className="flex gap-2">
                      <input 
                          type="text"
                          value={newMemoryText}
                          onChange={(e) => setNewMemoryText(e.target.value)}
                          placeholder="Inject new data parameter..."
                          className="flex-1 bg-black border border-slate-700 p-2 text-xs text-white focus:border-lucia-primary outline-none font-mono"
                      />
                      <button 
                          onClick={handleAddMemory}
                          className="bg-lucia-primary/20 text-lucia-primary border border-lucia-primary hover:bg-lucia-primary hover:text-white text-xs px-3 transition-colors font-mono"
                      >
                          COMMIT
                      </button>
                  </div>
                  <div className="flex gap-2">
                     <select 
                          value={newMemoryType}
                          onChange={(e) => setNewMemoryType(e.target.value as MemoryType)}
                          className="bg-slate-900 border border-slate-700 text-[10px] text-slate-300 px-1 outline-none font-mono"
                      >
                          {Object.values(MemoryType).map(t => (
                              <option key={t} value={t}>{t}</option>
                          ))}
                      </select>
                      <input 
                          type="text" 
                          value={newMemoryTags} 
                          onChange={(e) => setNewMemoryTags(e.target.value)}
                          placeholder="Tags: sys, user, project"
                          className="bg-black border border-slate-700 text-[10px] text-white px-2 flex-1 outline-none font-mono"
                      />
                  </div>
              </div>

              {/* Memory List */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin scrollbar-thumb-slate-700">
                  {memories.map((mem) => {
                      const colorClass = getMemoryColor(mem.type);
                      return (
                          <div key={mem.id} className={`border-l pl-2 py-1 relative group hover:bg-white/5 transition-colors ${colorClass}`}>
                              <div className="flex justify-between items-start">
                                  <span className="text-[8px] font-mono opacity-60 uppercase">{mem.type}</span>
                                  <button 
                                      onClick={() => handleDeleteMemory(mem.id)}
                                      className="text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-mono"
                                  >
                                      [DEL]
                                  </button>
                              </div>
                              <p className="text-xs text-slate-300 mt-0.5 font-mono leading-tight">{mem.content}</p>
                          </div>
                      );
                  })}
              </div>
          </div>
      </div>
    </div>
  );
};

export default Dashboard;
