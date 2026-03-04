
import React, { useEffect, useState } from 'react';
import { Tab } from '../types';

interface SidebarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const [status, setStatus] = useState('En línea 🟢');
  const [load, setLoad] = useState(34);

  useEffect(() => {
    // Poll for status
    const checkState = () => {
        const storedStatus = localStorage.getItem('lucia_current_status');
        if (storedStatus && storedStatus !== status) {
            setStatus(storedStatus);
        }
        // Simulate CPU load fluctuation
        setLoad(prev => Math.min(99, Math.max(10, prev + (Math.random() * 10 - 5))));
    };
    const interval = setInterval(checkState, 1500);
    return () => clearInterval(interval);
  }, [status]);

  const navItems = [
    { id: Tab.CHAT, label: 'TERMINAL // MAIN', icon: '⚡' },
    { id: Tab.DASHBOARD, label: 'SYSTEM // CORE', icon: '💠' },
    { id: Tab.GALLERY, label: 'ASSETS // VISUAL', icon: '📂' },
  ];

  return (
    <aside className="w-full md:w-64 h-20 md:h-full bg-lucia-dark border-b md:border-b-0 md:border-r border-slate-800 flex md:flex-col justify-between p-4 z-50">
      <div>
        <div className="mb-10 hidden md:block pl-2 border-l-2 border-lucia-primary">
          <h1 className="font-display text-xl font-bold text-white tracking-widest">
            LUCÍA <span className="text-lucia-primary">V3.1</span>
          </h1>
          <p className="text-[10px] text-slate-400 tracking-[0.2em] mt-1 font-mono">ARCHITECT BUILD</p>
        </div>

        <nav className="flex md:flex-col justify-around md:justify-start space-x-4 md:space-x-0 md:space-y-2 w-full">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`
                group flex items-center w-full p-3 rounded-sm transition-all duration-200
                ${activeTab === item.id 
                  ? 'bg-lucia-primary/10 border-l-2 border-lucia-primary text-lucia-primary' 
                  : 'text-slate-500 hover:text-white hover:bg-white/5 border-l-2 border-transparent'}
              `}
            >
              <span className="mr-3 text-lg md:text-xl">{item.icon}</span>
              <span className={`text-xs font-mono uppercase tracking-wider hidden md:block ${activeTab === item.id ? 'font-bold' : 'font-normal'}`}>
                {item.label}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <div className="hidden md:block space-y-4 font-mono">
         {/* System Load Widget */}
        <div className="p-3 border border-slate-800 bg-black/40">
           <div className="flex justify-between items-center mb-2">
             <span className="text-[10px] text-slate-500 uppercase">CPU Load</span>
             <span className="text-[10px] text-lucia-primary">{Math.floor(load)}%</span>
           </div>
           <div className="w-full bg-slate-900 h-1">
              <div 
                className="h-full bg-lucia-primary transition-all duration-500" 
                style={{ width: `${load}%` }}
              />
           </div>
           
           <div className="flex gap-1 mt-1">
             {[...Array(8)].map((_, i) => (
               <div key={i} className={`h-1 w-full ${i < (load/12) ? 'bg-lucia-primary' : 'bg-slate-800'}`} />
             ))}
           </div>
        </div>

        <div className="p-3 border border-slate-800 bg-black/40">
          <div className="flex justify-between items-center mb-1">
             <span className="text-[10px] text-slate-500 uppercase">Status</span>
             <div className="w-2 h-2 rounded-full bg-lucia-success animate-pulse"></div>
          </div>
          <div className="text-xs text-white truncate">
              {status}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
