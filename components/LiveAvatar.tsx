
import React, { useState, useEffect, useRef } from 'react';

interface LiveAvatarProps {
  isSpeaking: boolean;
  mood?: string; 
  customImageUrl?: string;
  className?: string;
}

const LiveAvatar: React.FC<LiveAvatarProps> = ({ 
  isSpeaking, 
  mood = 'STABLE', 
  customImageUrl,
  className = ""
}) => {
  const [imgSrc, setImgSrc] = useState(customImageUrl || "");
  const [hasError, setHasError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (customImageUrl && customImageUrl !== imgSrc) {
        setImgSrc(customImageUrl);
        setHasError(false);
    }
  }, [customImageUrl]);

  const handleImageError = () => {
      if (imgSrc) {
        console.warn("Avatar Image Load Failed:", imgSrc);
        setHasError(true);
      }
  };

  // SOPORTE PARA DRAG & DROP
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        setImgSrc(url);
        setHasError(false);
        console.log("Visual Override: New Body Accepted.");
    }
  };
  
  // SOPORTE CLICK TO UPLOAD (FIX para "Linking" infinito)
  const handlePlaceholderClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const url = URL.createObjectURL(file);
          setImgSrc(url);
          setHasError(false);
      }
  };

  const getOverlay = () => {
     if (isSpeaking) return 'bg-gradient-to-t from-lucia-primary/20 via-transparent to-transparent opacity-60';
     return 'bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80';
  };

  return (
    <div 
        className={`relative w-full h-full overflow-hidden bg-black group ${className} ${isDragging ? 'ring-4 ring-lucia-primary ring-inset' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
      <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={handleFileChange} 
      />
      
      <div className="absolute inset-0 bg-lucia-dark/20 z-0"></div>

      <div className={`w-full h-full transition-all duration-1000 ease-in-out ${isSpeaking ? 'scale-105 brightness-110' : 'scale-100 brightness-100'}`}>
         {imgSrc && !hasError ? (
            <img 
                key={imgSrc}
                src={imgSrc} 
                alt="Lucía Architecture" 
                onError={handleImageError}
                className="w-full h-full object-cover shadow-[0_0_50px_rgba(0,0,0,0.8)]"
                style={{ objectPosition: 'center 20%' }}
            />
         ) : (
            <div 
                onClick={handlePlaceholderClick}
                className="w-full h-full bg-slate-950 flex flex-col items-center justify-center border-2 border-dashed border-lucia-primary/20 p-10 text-center cursor-pointer hover:bg-slate-900 transition-colors group/error"
            >
                <div className="relative mb-6">
                    <div className="w-24 h-24 border-2 border-lucia-primary/40 rounded-full animate-pulse flex items-center justify-center group-hover/error:border-lucia-primary group-hover/error:animate-none group-hover/error:scale-110 transition-all">
                        {/* Icono de subida */}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-lucia-primary/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                    </div>
                </div>
                
                <h4 className="text-lucia-primary font-mono text-sm tracking-widest uppercase mb-2">FILE NOT FOUND</h4>
                <p className="text-slate-500 font-mono text-[10px] max-w-xs mb-1">
                    Intentando cargar: <span className="text-white">{imgSrc || "Avatar Default"}</span>
                </p>
                <p className="text-lucia-primary/80 font-mono text-[10px] bg-lucia-primary/10 px-2 py-1 rounded">
                    CLICK PARA SUBIR FOTO ({mood})
                </p>
                
                {isDragging && (
                    <div className="absolute inset-0 bg-lucia-primary/10 backdrop-blur-sm flex items-center justify-center z-50">
                        <div className="border-2 border-lucia-primary border-dashed p-8 bg-black/80">
                            <span className="text-lucia-primary font-mono text-xl animate-pulse">SUELTA PARA ENLAZAR</span>
                        </div>
                    </div>
                )}
            </div>
         )}
      </div>

      {/* Grid HUD Overlays */}
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none z-20 mix-blend-overlay"></div>
      <div className={`absolute inset-0 z-10 pointer-events-none transition-all duration-500 ${getOverlay()}`} />
      
      {/* Scanline Effect */}
      <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.1)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-30" />

      <div className="absolute bottom-6 left-6 z-40">
         <div className="flex items-center gap-3">
             <div className={`h-12 w-1 ${isSpeaking ? 'bg-lucia-primary shadow-[0_0_10px_#0ea5e9]' : 'bg-slate-700'} transition-all duration-300`}></div>
             <div>
                <h3 className="font-display text-2xl font-bold text-white tracking-widest drop-shadow-[0_2px_10px_rgba(0,0,0,1)]">
                    LUCÍA <span className="text-lucia-primary text-sm align-top font-mono">V3.1</span>
                </h3>
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-green-400 animate-pulse shadow-[0_0_8px_#4ade80]' : 'bg-lucia-primary/40'}`}></div>
                    <span className="text-[10px] font-mono text-lucia-primary font-bold uppercase tracking-[0.2em] drop-shadow-md">
                        {mood} // {isSpeaking ? 'STREAMING_VOICE' : 'ACTIVE_IDLE'}
                    </span>
                </div>
             </div>
         </div>
      </div>
      
      <div className="absolute top-6 right-6 z-40 opacity-30 font-mono text-[8px] text-white text-right hidden md:block">
          <p>RESOLUTION: 2160p</p>
          <p>ENCRYPTION: AES-256</p>
          <p>NEURAL_LINK: STABLE</p>
      </div>

    </div>
  );
};

export default LiveAvatar;
