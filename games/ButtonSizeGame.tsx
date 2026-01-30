import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { Check, X as XIcon } from 'lucide-react';
import { translations } from '../translations';
import { AUDIO_ASSETS } from '../constants';
import { playGlobalSound } from '../audioManager';

const ButtonSizeGame: React.FC<GameProps> = ({ onComplete, onUpdateSettings, currentSettings }) => {
  const initialStr = currentSettings.buttonWidth.toString().padStart(3, '0');
  const [reels, setReels] = useState([
      parseInt(initialStr[0] || '0'), 
      parseInt(initialStr[1] || '0'), 
      parseInt(initialStr[2] || '0')
  ]);
  
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [confetti, setConfetti] = useState(false);
  const t = translations[currentSettings.currentLanguage].buttonSizeGame;
  const intervalRefs = useRef<(number | undefined)[]>([]);
  const spinAudioRef = useRef<HTMLAudioElement | null>(null);
  const isComfirm = useRef(false);
  let prevComfirmWidth = currentSettings.buttonWidth;

  const playSound = (key: keyof typeof AUDIO_ASSETS) => {
      playGlobalSound(key, currentSettings.volume);
  };

  useEffect(() => {
    return () => {
      intervalRefs.current.forEach(clearInterval);
    };
  }, []);

  const startSpin = () => {
    if (isSpinning) return;
    const audio = new Audio(AUDIO_ASSETS.FX_spin);
    audio.volume = currentSettings.volume / 100;
    audio.play();
    spinAudioRef.current = audio;
    setIsSpinning(true);
    setResult(null);
    setConfetti(false);

    intervalRefs.current.forEach(clearInterval);
    intervalRefs.current = [];

    const durations = [1200, 2400, 3600];

    durations.forEach((duration, index) => {
      const id = window.setInterval(() => {
        setReels(prev => {
          const next = [...prev];
          next[index] = (next[index] + 1) % 6; 
          return next;
        });
      }, 50);

      intervalRefs.current.push(id);

      setTimeout(() => {
        clearInterval(id);
        setReels(prev => {
           const final = [...prev];
           final[index] = Math.floor(Math.random() * 6);
           return final;
        });
        
        if (index === 2) {
           setIsSpinning(false);
        }
      }, duration);
    });
  };

  const prevSpinning = useRef(false);
  useEffect(() => {
      if (prevSpinning.current && !isSpinning) {
          const numStr = reels.join('');
          const val = parseInt(numStr, 10);
          setResult(val);

          if (onUpdateSettings) {
              onUpdateSettings({ buttonWidth: val });
          }

          if (reels[0] === reels[1] && reels[1] === reels[2]) {
              setConfetti(true);
              playSound('FX_777');
          }
      }
      prevSpinning.current = isSpinning;
  }, [isSpinning, reels, onUpdateSettings]);

  useEffect(() => {
  return () => {
    spinAudioRef.current?.pause();
    spinAudioRef.current = null;
    if (!isComfirm.current) onUpdateSettings?.({ buttonWidth: prevComfirmWidth });
  };
}, []);

  const handleConfirm = () => {
      const numStr = reels.join('');
      const val = parseInt(numStr, 10);
      isComfirm.current = true;
      playSound('FX_confirm');
      onComplete(true, { buttonWidth: val });
  };

  const slotClass = "w-16 h-24 sm:w-24 sm:h-36 bg-gray-50 rounded-lg border-2 border-gray-300 shadow-inner flex items-center justify-center overflow-hidden relative shrink-0";
  const numClass = `text-5xl sm:text-8xl font-bold text-black`;

  return (
    <div className="flex flex-col items-center justify-start w-full h-full bg-white overflow-y-auto relative py-4 px-4">
      <div className="flex flex-col items-center w-full max-w-4xl mx-auto my-auto z-10">
      {confetti && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
             {[...Array(50)].map((_, i) => (
                 <div key={i} className="confetti-piece" style={{
                     left: `${Math.random() * 100}%`,
                     animationDelay: `${Math.random() * 2}s`,
                     backgroundColor: `hsl(0, 0%, ${Math.random() * 100}%)`
                 }} />
             ))}
          </div>
      )}

      {/* Slots Container */}
      <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-4 p-4 sm:p-8 bg-white rounded-3xl shadow-sm border-4 border-black mb-10 z-10 max-w-full">
          {reels.map((num, idx) => (
              <div key={idx} className={slotClass}>
                 <div className="relative w-full h-full flex items-center justify-center">
                     <span className={`${numClass} ${isSpinning ? 'animate-blur-motion' : ''}`}>
                        {num}
                     </span>
                 </div>
                 <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10 pointer-events-none"></div>
                 <div className="absolute top-1/2 left-0 w-full h-1 bg-black/10 pointer-events-none"></div>
              </div>
          ))}

          <div className="flex items-center justify-center w-8 sm:w-12 h-24 sm:h-36">
             <XIcon size={48} strokeWidth={4} className="text-gray-400" />
          </div>

          <div className={slotClass}>
                 <div className="relative w-full h-full flex items-center justify-center">
                     <span className={numClass}>5</span>
                 </div>
                 <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10 pointer-events-none"></div>
                 <div className="absolute top-1/2 left-0 w-full h-1 bg-black/10 pointer-events-none"></div>
          </div>
          <div className={slotClass}>
                 <div className="relative w-full h-full flex items-center justify-center">
                     <span className={numClass}>0</span>
                 </div>
                 <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10 pointer-events-none"></div>
                 <div className="absolute top-1/2 left-0 w-full h-1 bg-black/10 pointer-events-none"></div>
          </div>
      </div>

      <div className="flex flex-col items-center justify-start h-32 z-10">
          {result === null && !isSpinning && (
              <button 
                onClick={startSpin} 
                className="w-24 h-24 rounded-full border-b-8 border-gray-800 bg-black flex items-center justify-center transition-all hover:scale-105 active:scale-95 active:border-b-0 active:translate-y-2"
              >
                  <span className="text-white font-bold text-xl drop-shadow-md">{t.spin}</span>
              </button>
          )}
          
          {isSpinning && (
               <div className="w-24 h-24 rounded-full border-4 border-gray-200 bg-gray-100 flex items-center justify-center shadow-inner">
                  <span className="text-gray-400 font-bold animate-pulse">...</span>
               </div>
          )}

          {result !== null && (
              <div className="text-center animate-bounce-in flex flex-col items-center">
                  <p className="text-xl font-bold text-gray-900 mb-4 bg-white px-6 py-2 rounded-full border-2 border-black">
                      {t.width}: {result}px
                  </p>
                  
                  <div className="flex gap-4">
                    <button 
                        onClick={() => {
                            playSound('FX_click');
                            startSpin();
                        }}
                        className="px-6 py-3 bg-white text-gray-900 font-bold rounded-full border-2 border-black hover:bg-gray-50 transition-colors"
                    >
                        {t.retry}
                    </button>
                    <button 
                        onClick={handleConfirm}
                        className="px-8 py-3 bg-black text-white font-bold rounded-full hover:bg-gray-800 flex items-center gap-2 transform hover:-translate-y-1 transition-transform"
                    >
                        <Check size={20} /> {t.confirm}
                    </button>
                  </div>
              </div>
          )}
      </div>
      </div>
      <style>{`
        .animate-blur-motion {
            animation: blurScroll 0.1s infinite;
        }
        @keyframes blurScroll {
            0% { transform: translateY(-10px); filter: blur(2px); }
            50% { transform: translateY(10px); filter: blur(4px); }
            100% { transform: translateY(-10px); filter: blur(2px); }
        }
        .confetti-piece {
            position: absolute;
            width: 12px;
            height: 12px;
            top: -20px;
            animation: fall 3s linear infinite;
        }
        @keyframes fall {
            to { transform: translateY(110vh) rotate(720deg); }
        }
      `}</style>
    </div>
  );
};

export default ButtonSizeGame;