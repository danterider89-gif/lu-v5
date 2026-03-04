
import React, { useState } from 'react';
import Sidebar from './Sidebar';
import ChatInterface from './ChatInterface';
import Dashboard from './Dashboard';
import Gallery from './Gallery';
import { Tab } from '../types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.CHAT);
  // Estado central para el Avatar Manual (controlado por Rodri)
  const [manualAvatar, setManualAvatar] = useState<string | null>(null);

  const renderContent = () => {
    switch (activeTab) {
      case Tab.CHAT:
        return <ChatInterface manualAvatar={manualAvatar} />;
      case Tab.DASHBOARD:
        return <Dashboard />;
      case Tab.GALLERY:
        return <Gallery onSetAvatar={(url) => {
            setManualAvatar(url);
            // Opcional: Volver al chat automáticamente al elegir avatar
            // setActiveTab(Tab.CHAT); 
        }} />;
      default:
        return <ChatInterface manualAvatar={manualAvatar} />;
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen bg-lucia-black text-gray-200 overflow-hidden font-sans selection:bg-lucia-primary selection:text-white">
      {/* Background Texture Overlay */}
      <div className="fixed inset-0 z-0 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-gray-800 via-black to-black" />
      <div className="fixed inset-0 z-0 opacity-10 pointer-events-none bg-grid-pattern" />
      
      {/* Sidebar Navigation */}
      <div className="relative z-20">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 flex flex-col h-[calc(100vh-80px)] md:h-screen overflow-hidden bg-black/40 backdrop-blur-sm">
        {/* Top Bar for Desktop Visuals */}
        <div className="hidden md:flex justify-between items-center p-4 border-b border-gray-800/50 bg-black/20 h-16">
            <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-lucia-primary rounded-full animate-pulse"></span>
                <span className="text-xs font-mono text-gray-500 uppercase tracking-widest">
                    Gemini-3-Flash // Active
                </span>
            </div>
            <div className="font-mono text-xs text-lucia-primary tracking-[0.3em]">
                PROTOCOL: HUMAN_EVOLUTION_V3
            </div>
        </div>

        {/* Content Render */}
        <div className="flex-1 overflow-hidden relative">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
