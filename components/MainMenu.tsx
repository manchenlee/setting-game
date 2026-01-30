import React from 'react';
import { Check, Settings as SettingsIcon, Play, Lock, Bug } from 'lucide-react';
import { CompletionStatus, MiniGameType, Language } from '../types';
import { translations } from '../translations';
import { AUDIO_ASSETS } from '../constants';
import { playGlobalSound } from '../audioManager';

interface MainMenuProps {
  completionStatus: CompletionStatus;
  onSelectGame: (game: MiniGameType) => void;
  onStartPinball: () => void;
  currentLanguage: Language;
  volume?: number;
}

const MenuItem: React.FC<{
  label: string;
  isComplete: boolean;
  onClick: () => void;
  onMouseEnter?: () => void;
  delay: number;
  isLast?: boolean;
}> = ({ label, isComplete, onClick, onMouseEnter, delay, isLast }) => (
  <button
    onClick={onClick}
    onMouseEnter={onMouseEnter}
    className={`w-full p-4 flex-1 flex items-center justify-between hover:bg-gray-50 transition-colors group relative
      ${!isLast ? 'border-b-2 border-gray-200' : ''}
    `}
    style={{ animation: `fadeIn 0.5s ease-out ${delay}s backwards` }}
  >
    <span className={`font-bold text-2xl text-center w-full group-hover:scale-105 transition-transform ${isComplete ? 'text-green-700' : 'text-gray-800'}`}>
      {label}
    </span>
    
    {isComplete && (
        <div className="absolute right-8 text-green-600">
            <Check size={32} strokeWidth={3} />
        </div>
    )}
  </button>
);

const MainMenu: React.FC<MainMenuProps> = ({ completionStatus, onSelectGame, onStartPinball, currentLanguage, volume = 50 }) => {
  const allComplete = Object.values(completionStatus).every(Boolean);
  const t = translations[currentLanguage].menu;

  const playSound = (key: keyof typeof AUDIO_ASSETS) => {
      playGlobalSound(key, volume);
  };

  return (
    <div className="flex flex-col items-center justify-start w-full h-full relative z-10 p-4">
      <div className="flex flex-col items-center w-full my-4 md:my-auto shrink-0">
      <div className="flex items-center gap-4 mb-6 z-10 relative group">
        <h1 className="text-5xl font-black text-gray-900 tracking-tight">
            Setting Game
        </h1>
      </div>

      {/* The Menu Box */}
      <div className="w-full max-w-4xl h-[60vh] md:h-[70vh] min-h-[350px] bg-white border-4 border-gray-900 rounded-3xl overflow-hidden z-10 flex flex-col">
        <MenuItem 
          label={t.languageSetting} 
          isComplete={completionStatus.language} 
          onClick={() => { playSound('FX_language'); onSelectGame('language'); }} 
          onMouseEnter={() => playSound('FX_language')}
          delay={0.1}
        />
        <MenuItem 
          label={t.ageVerification} 
          isComplete={completionStatus.age} 
          onClick={() => { playSound('FX_age'); onSelectGame('age'); }} 
          onMouseEnter={() => playSound('FX_age')}
          delay={0.2}
        />
        <MenuItem 
          label={t.buttonSizeSetting} 
          isComplete={completionStatus.buttonSize} 
          onClick={() => { playSound('FX_buttonSize'); onSelectGame('buttonSize'); }} 
          onMouseEnter={() => playSound('FX_buttonSize')}
          delay={0.3}
        />
        <MenuItem 
          label={t.volumeSetting} 
          isComplete={completionStatus.volume} 
          onClick={() => { playSound('FX_volume'); onSelectGame('volume'); }} 
          onMouseEnter={() => playSound('FX_volume')}
          delay={0.4}
          isLast={!allComplete} 
        />

        {/* Start Game Button */}
        <button
          onClick={() => {
              if (allComplete) {
                  playSound('FX_complete');
                  onStartPinball();
              }
          }}
          onMouseEnter={() => {
              if (allComplete) playSound('FX_complete');
          }}
          disabled={!allComplete}
          className={`w-full p-5 flex-1 font-bold text-2xl flex items-center justify-center gap-3 transition-all duration-300
            ${allComplete 
              ? 'bg-black text-white hover:bg-gray-800 cursor-pointer' 
              : 'bg-gray-100 text-gray-400 cursor-not-allowed border-t-2 border-gray-200'
            }`}
        >
         {allComplete ? <Play fill="currentColor" size={24} /> : <Lock size={24} />}
          {t.settingComplete}
        </button>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      </div>
    </div>
  );
};

export default MainMenu;