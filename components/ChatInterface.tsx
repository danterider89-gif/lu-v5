
import React, { useState, useEffect, useRef } from 'react';
import { Message, MessageRole, Attachment } from '../types';
import { sendMessageToGemini } from '../services/geminiService';
import { connectToLiveSession, disconnectLiveSession } from '../services/liveService';
import { findRelevantMemories } from '../services/memoryService';
import { speakText } from '../services/ttsService';
import AudioVisualizer from './AudioVisualizer';
import LiveAvatar from './LiveAvatar';
import { MOCK_GALLERY } from '../constants';

// Mapa ampliado para mayor robustez
const MOOD_AVATAR_MAP: Record<string, string> = {
    // Foto 1: Black Leather (Autoridad/Técnica/Dominante)
    'CONFIDENT': '1',
    'ANNOYED': '1',
    'STRICT': '1',
    'COMMANDING': '1',
    'SERIOUS': '1',
    'ANGRY': '1',
    'DOMINANT': '1',
    
    // Foto 2: Gold Holo (Éxito/Futuro/Impresionada)
    'IMPRESSED': '2',
    'EXCITED': '2',
    'PROUD': '2',
    'AMAZED': '2',
    'HAPPY': '2',

    // Foto 3: Red Silk (Personal/Suave/Romántica)
    'SOFT': '3',
    'CALM': '3',
    'REFLECTIVE': '3',
    'ROMANTIC': '3',
    'SEDUCTIVE': '3',
    'INTIMATE': '3',
    'LOVE': '3',
    
    // Foto 4: Outdoor (Planificación/Camino/Logística)
    'FOCUSED': '4',
    'PLANNING': '4',
    'LOGICAL': '4',
    'THINKING': '4',
    
    // Foto 5: Studio Gold (Por defecto/Energía Alta)
    'STABLE': '5',
    'OPTIMAL': '5',
    'PLAYFUL': '5',
    'DEFAULT': '5',
    'NORMAL': '5',
    'SASSY': '5'
};

interface ChatInterfaceProps {
    manualAvatar?: string | null;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ manualAvatar }) => {
  const [messages, setMessages] = useState<Message[]>(() => {
      const saved = localStorage.getItem('lucia_chat_history');
      if (saved) {
          try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
      return [
        {
           id: 'init-sys',
           role: MessageRole.MODEL,
           text: "Enlace establecido. Estoy aquí, Rodri. ¿Empezamos el despliegue?",
           timestamp: Date.now(),
        }
      ];
  });

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentMood, setCurrentMood] = useState('STABLE');
  const [status, setStatus] = useState('Online 🟢');

  const [isLiveActive, setIsLiveActive] = useState(false);
  const [liveStatus, setLiveStatus] = useState('DISCONNECTED');
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(MOCK_GALLERY.find(g => g.id === '5')?.url || '');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { localStorage.setItem('lucia_chat_history', JSON.stringify(messages)); }, [messages]);
  useEffect(() => { scrollToBottom(); }, [messages]);

  // Efecto para cambiar el avatar cuando cambia el humor o hay override manual
  useEffect(() => {
      if (manualAvatar) {
          setCurrentAvatarUrl(manualAvatar);
      } else {
          // Normalizar mood a mayúsculas para el mapa
          const normalizedMood = currentMood.toUpperCase();
          const avatarId = MOOD_AVATAR_MAP[normalizedMood] || '5'; // Default a foto 5 si no hay match
          
          const galleryItem = MOCK_GALLERY.find(item => item.id === avatarId);
          if (galleryItem) {
              setCurrentAvatarUrl(galleryItem.url);
          }
      }
  }, [currentMood, manualAvatar]);

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); };

  const handleClearMemory = () => {
      if (window.confirm("¿Ejecutar purga de caché de sesión local?")) {
          localStorage.removeItem('lucia_chat_history');
          window.location.reload();
      }
  }

  const handleSend = async () => {
    if (!input.trim() && attachments.length === 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: MessageRole.USER,
      text: input,
      timestamp: Date.now(),
      attachments: attachments
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachments([]);
    setIsLoading(true);

    try {
        const relevantMemories = findRelevantMemories(userMessage.text);
        const response = await sendMessageToGemini(userMessage.text, userMessage.attachments, 0, relevantMemories);
        
        const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: MessageRole.MODEL,
            text: response.text,
            internalThought: response.internalThought,
            timestamp: Date.now(),
            sources: response.sources
        };

        setMessages(prev => [...prev, botMessage]);
        
        if (response.mood) {
            console.log("Mood detected:", response.mood); // Debug
            setCurrentMood(response.mood);
        }
        if (response.status) setStatus(response.status);

        setIsSpeaking(true);
        await speakText(response.text);
        setIsSpeaking(false);

    } catch (error) {
        console.error(error);
        setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            role: MessageRole.MODEL,
            text: "Error de enlace. Revisa la consola.",
            timestamp: Date.now(),
            isError: true
        }]);
        setIsSpeaking(false);
    } finally {
        setIsLoading(false);
    }
  };

  const toggleLiveSession = async () => {
      if (isLiveActive) {
          await disconnectLiveSession();
          setIsLiveActive(false);
          setLiveStatus('DISCONNECTED');
      } else {
          try {
              setIsLiveActive(true);
              await connectToLiveSession(
                  (mood) => setCurrentMood(mood),
                  (status) => setLiveStatus(status)
              );
          } catch (e) {
              console.error(e);
              setIsLiveActive(false);
              setLiveStatus('ERROR');
          }
      }
  };
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
       if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const reader = new FileReader();
          reader.onload = (ev) => {
              if (ev.target?.result) {
                  const base64 = (ev.target.result as string).split(',')[1];
                  const type = file.type.startsWith('video') ? 'video' : 'image';
                  setAttachments(prev => [...prev, {type, url: URL.createObjectURL(file), base64, mimeType: file.type}]);
              }
          };
          reader.readAsDataURL(file);
      }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col-reverse md:flex-row h-full relative overflow-hidden bg-lucia-black">
      
      <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col h-[60%] md:h-full border-r border-slate-800 bg-lucia-black z-10 relative">
          
          <div className="absolute top-2 right-4 z-20">
              <button onClick={handleClearMemory} className="text-[10px] text-slate-600 hover:text-lucia-warning font-mono transition-colors">
                  [PURGE_LOGS]
              </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-700">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === MessageRole.USER ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%]`}>
                   <div className={`flex items-center gap-2 mb-1 text-[10px] font-mono uppercase tracking-widest ${msg.role === MessageRole.USER ? 'justify-end text-slate-500' : 'justify-start text-lucia-primary'}`}>
                       <span>{msg.role === MessageRole.USER ? 'USR: RODRI' : 'SYS: LUCÍA'}</span>
                   </div>

                   <div className={`
                     relative p-3 rounded-sm border backdrop-blur-sm
                     ${msg.role === MessageRole.USER 
                        ? 'bg-slate-900/50 border-slate-700 text-slate-200' 
                        : 'bg-lucia-dark/80 border-lucia-primary/20 text-slate-100 shadow-[0_0_10px_rgba(14,165,233,0.05)]'}
                     ${msg.isError ? 'border-red-500/50 text-red-300' : ''}
                   `}>
                     {msg.internalThought && (
                         <div className="mb-2 pl-2 border-l border-lucia-success/50 text-[10px] font-mono text-lucia-success/70">
                             // {msg.internalThought}
                         </div>
                     )}
                     
                     {msg.attachments && msg.attachments.length > 0 && (
                         <div className="flex gap-2 mb-3">
                             {msg.attachments.map((att, i) => (
                                 <div key={i} className="border border-slate-700 p-1 bg-black">
                                     <img src={att.url} className="h-20 w-auto object-cover opacity-80" />
                                 </div>
                             ))}
                         </div>
                     )}

                     <div className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                         {msg.text}
                     </div>

                     {msg.sources && msg.sources.length > 0 && (
                         <div className="mt-3 pt-2 border-t border-white/5 flex flex-wrap gap-2">
                             {msg.sources.map((src, idx) => (
                                 <a key={idx} href={src.uri} target="_blank" rel="noopener noreferrer" className="text-[9px] text-lucia-primary hover:underline font-mono">
                                     [SRC: {src.title.substring(0, 15)}...]
                                 </a>
                             ))}
                         </div>
                     )}
                   </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 border-t border-slate-800 bg-lucia-black">
            <div className="flex items-end gap-2 bg-slate-900/50 border border-slate-800 p-1">
                <button onClick={() => fileInputRef.current?.click()} className="p-2 text-slate-500 hover:text-white transition-all">
                    +
                </button>
                <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*,video/*" onChange={handleFileSelect} />
                
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Escribe a Lucía..."
                    rows={1}
                    className="w-full bg-transparent border-none outline-none resize-none font-mono text-sm text-white placeholder-slate-600 py-2 h-10"
                />
                
                <button onClick={handleSend} disabled={!input.trim() && attachments.length === 0} className="p-2 text-lucia-primary hover:text-white transition-colors">
                    ➜
                </button>
            </div>
          </div>
      </div>

      <div className="w-full md:w-[55%] lg:w-[60%] h-[40%] md:h-full relative border-b md:border-b-0 md:border-l border-slate-800 bg-black">
          {manualAvatar && (
              <div className="absolute top-4 left-4 z-50 flex items-center gap-2 pointer-events-none">
                  <div className="w-1.5 h-1.5 bg-lucia-primary rounded-full animate-pulse"></div>
                  <span className="text-[9px] font-mono text-lucia-primary tracking-widest bg-black/50 px-1">OVERRIDE_ACTIVE</span>
              </div>
          )}

          <LiveAvatar 
             isSpeaking={isSpeaking || (isLiveActive && liveStatus === 'CONNECTED')} 
             mood={currentMood}
             customImageUrl={currentAvatarUrl}
             className="h-full w-full object-cover"
          />
          
          <div className="absolute bottom-6 right-6 z-50 flex items-center gap-4">
               <div className={`transition-opacity duration-300 ${(isSpeaking || isLiveActive) ? 'opacity-100' : 'opacity-0'}`}>
                   <AudioVisualizer isActive={isSpeaking || (isLiveActive && liveStatus === 'CONNECTED')} />
               </div>

               <button 
                  onClick={toggleLiveSession}
                  className={`
                    w-12 h-12 flex items-center justify-center transition-all duration-300 border
                    ${isLiveActive 
                        ? 'bg-red-500/20 border-red-500 text-red-500 animate-pulse' 
                        : 'bg-lucia-primary/10 border-lucia-primary text-lucia-primary hover:bg-lucia-primary hover:text-black'}
                  `}
               >
                   {isLiveActive ? '■' : '▶'}
               </button>
          </div>
      </div>
    </div>
  );
};

export default ChatInterface;
