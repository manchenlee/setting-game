import React, { useState, useEffect } from 'react';
import MainMenu from './components/MainMenu';
import RedButton from './components/RedButton';
import LanguageGame from './games/LanguageGame';
import AgeGame from './games/AgeGame';
import ButtonSizeGame from './games/ButtonSizeGame';
import VolumeGame from './games/VolumeGame';
import PinballGame from './games/PinballGame';
import { CompletionStatus, GameStatus, MiniGameType, Settings } from './types';
import { X, Lock, Loader2 } from 'lucide-react';
import { translations } from './translations';
import { AUDIO_ASSETS, AGE_GAME_ELEMENTS } from './constants';
import { preloadAudioAssets, playGlobalSound } from './audioManager';

const INITIAL_SETTINGS: Settings = {
  currentLanguage: 'en',
  targetAge: 0,
  buttonWidth: 200, // px
  volume: 50
};

const INITIAL_COMPLETION: CompletionStatus = {
  language: false,
  age: false,
  buttonSize: false,
  volume: false
};

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [status, setStatus] = useState<GameStatus>('menu');
  const [activeGame, setActiveGame] = useState<MiniGameType>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [settings, setSettings] = useState<Settings>(INITIAL_SETTINGS);
  const [completion, setCompletion] = useState<CompletionStatus>(INITIAL_COMPLETION);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const playSound = (key: keyof typeof AUDIO_ASSETS) => {
          playGlobalSound(key, settings.volume);
  };

  // Preload Assets to prevent Lag
  useEffect(() => {
    const loadAssets = async () => {
      const audioCount = Object.keys(AUDIO_ASSETS).length;
      const imageUrls = AGE_GAME_ELEMENTS.map(el => el.image);
      const totalAssets = audioCount + imageUrls.length;
      let loadedCount = 0;

      const updateProgress = () => {
        loadedCount++;
        setLoadingProgress(Math.round((loadedCount / totalAssets) * 100));
      };

      const loadImage = (src: string) => {
        return new Promise<void>((resolve) => {
          const img = new Image();
          img.src = src;
          img.onload = () => { updateProgress(); resolve(); };
          img.onerror = () => { updateProgress(); resolve(); }; // Continue even if fail
        });
      };

      try {
        await Promise.all([
          ...imageUrls.map(loadImage),
          preloadAudioAssets(() => updateProgress())
        ]);
      } catch (e) {
        console.error("Asset loading error", e);
      } finally {
        setIsLoading(false);
      }
    };

    loadAssets();
  }, []);

  // Get current translations based on settings
  const t = translations[settings.currentLanguage];

  const GAME_TITLES: Record<string, string> = {
    language: t.menu.languageSetting,
    age: t.menu.ageVerification,
    buttonSize: t.menu.buttonSizeSetting,
    volume: t.menu.volumeSetting
  };
  if (isLoading) {
  return (
    <div className="w-screen h-screen bg-gray-50 flex flex-col items-center justify-center font-sans">
      <Loader2 size={64} className="text-black animate-spin mb-4" />
      <h2 className="text-2xl font-bold text-gray-900 mb-2">LOADING...</h2>
      <div className="w-64 h-4 bg-gray-200 rounded-full overflow-hidden border border-gray-300">
          <div 
            className="h-full bg-black transition-all duration-200"
            style={{ width: `${loadingProgress}%` }}
          />
      </div>
      <p className="mt-2 text-gray-500 font-mono text-sm">{loadingProgress}%</p>
    </div>
  );
}


  if (!hasStarted) {
  const text = "CLICK TO START SETTING...";
  const subText = "ANYWHERE TO CONTINUE";

  return (
    <div 
      onClick={() => setHasStarted(true)}
      className="w-screen h-screen bg-white flex items-center justify-center cursor-pointer group overflow-hidden"
    >
      <style>{`
        @keyframes bouncyJump {
          0%, 40%, 100% {
            transform: translateY(0);
            animation-timing-function: cubic-bezier(0.8, 0, 1, 1); /* 快速落下 */
          }
          20% {
            transform: translateY(-15px); /* 跳更高 */
            animation-timing-function: cubic-bezier(0, 0, 0.2, 1); /* 快速升起 */
          }
        }
        .bouncy-letter {
          display: inline-block; /* 必須是 inline-block 動畫才會生效 */
          animation: bouncyJump 2.0s ease-out infinite; /* 更快的動畫速度，每次彈跳時間短 */
        }
      `}</style>

      <div className="text-center group-hover:scale-105 transition-transform duration-500">
        <h1 className="text-3xl md:text-5xl font-black text-black tracking-tighter flex justify-center">
          {text.split("").map((char, index) => (
            <span
              key={index}
              className="bouncy-letter" 
              style={{ 
                animationDelay: `${index * 0.1}s`, 
                whiteSpace: char === " " ? "pre" : "normal" 
              }}
            >
              {char}
            </span>
          ))}
        </h1>
        <p className="mt-8 text-gray-400 font-bold text-sm tracking-[0.3em] animate-pulse">
          {subText}
        </p>
      </div>
    </div>
  );
}

  const handleGameSelect = (game: MiniGameType) => {
    setActiveGame(game);
    setStatus('playing_minigame');
  };

  const handleGameComplete = (success: boolean, data?: Partial<Settings>) => {
    if (success && activeGame) {
      setCompletion(prev => ({ ...prev, [activeGame]: true }));
      if (data) {
        setSettings(prev => ({ ...prev, ...data }));
      }
    }
    setStatus('menu');
    setActiveGame(null);
  };

  const handleGameExit = () => {
    setStatus('menu');
    setActiveGame(null);
  };

  // Allows games to update settings in real-time (preview) without completing the game
  const handleGameUpdate = (data: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...data }));
  };

  const handleStartPinballRequest = () => {
    setShowConfirmModal(true);
  };

  const confirmStartPinball = () => {
    playSound('FX_warp');
    setShowConfirmModal(false);
    setStatus('playing_pinball');
  };

  const cancelStartPinball = () => {
    setShowConfirmModal(false);
  };

  const handleRestart = () => {
      setCompletion(INITIAL_COMPLETION);
      setSettings(INITIAL_SETTINGS);
      setStatus('menu');
  };

  if (isLoading) {
    return (
      <div className="w-screen h-screen bg-gray-50 flex flex-col items-center justify-center font-sans">
        <Loader2 size={64} className="text-black animate-spin mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">LOADING...</h2>
        <div className="w-64 h-4 bg-gray-200 rounded-full overflow-hidden border border-gray-300">
           <div 
             className="h-full bg-black transition-all duration-200"
             style={{ width: `${loadingProgress}%` }}
           />
        </div>
        <p className="mt-2 text-gray-500 font-mono text-sm">{loadingProgress}%</p>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-gray-50 flex flex-col overflow-hidden relative">
      {/* Main Content Area */}
      <div className="flex-grow relative w-full overflow-y-auto overflow-x-hidden flex flex-col scroll-smooth">
        
        {/* MENU MODE */}
        {status === 'menu' && (
          <MainMenu 
            completionStatus={completion} 
            onSelectGame={handleGameSelect}
            onStartPinball={handleStartPinballRequest}
            currentLanguage={settings.currentLanguage}
            volume={settings.volume}
          />
        )}

        {/* MINI-GAME MODE (Wrapper) */}
        {status === 'playing_minigame' && activeGame && (
          <div className="flex flex-col items-center justify-start min-h-full w-full p-4">
             <div className="flex flex-col items-center w-full my-auto z-10">
             <h2 className="text-5xl font-black text-gray-900 mb-6 tracking-tight">
                {GAME_TITLES[activeGame]}
             </h2>

             <div className="relative w-full max-w-4xl h-[60vh] md:h-[70vh]">
                <div className="w-full h-full bg-white border-4 border-gray-900 rounded-3xl overflow-hidden z-10 flex flex-col animate-in fade-in zoom-in duration-300">
                    <div className="flex-1 w-full h-full overflow-hidden">
                        {activeGame === 'language' && (
                        <LanguageGame currentSettings={settings} onComplete={handleGameComplete} onExit={handleGameExit} onUpdateSettings={handleGameUpdate} />
                        )}
                        {activeGame === 'age' && (
                        <AgeGame currentSettings={settings} onComplete={handleGameComplete} onExit={handleGameExit} onUpdateSettings={handleGameUpdate} />
                        )}
                        {activeGame === 'buttonSize' && (
                        <ButtonSizeGame currentSettings={settings} onComplete={handleGameComplete} onExit={handleGameExit} onUpdateSettings={handleGameUpdate} />
                        )}
                        {activeGame === 'volume' && (
                        <VolumeGame currentSettings={settings} onComplete={handleGameComplete} onExit={handleGameExit} onUpdateSettings={handleGameUpdate} />
                        )}
                    </div>
                </div>

                {/* Close Button */}
                <button 
                  onClick={() => {
                    playGlobalSound('FX_click', settings.volume);
                    handleGameExit();
                  }}
                  className="absolute -top-5 -right-5 z-50 flex items-center justify-center w-14 h-14 bg-white hover:bg-red-500 hover:text-white text-black border-4 border-black rounded-full transition-all hover:rotate-90 hover:scale-110 active:scale-95 shadow-sm"
                  aria-label="Exit Game"
                >
                    <X size={28} strokeWidth={4} />
                </button>
             </div>
             </div>
          </div>
        )}

        {/* PINBALL MODE */}
        {status === 'playing_pinball' && (
          <PinballGame currentSettings={settings} onComplete={handleGameComplete} onExit={handleRestart} />
        )}
      </div>

      {/* Persistent Red Button - Only show in non-physics modes */}
      {status !== 'playing_pinball' && (
  <div className="w-full p-4 z-50 shrink-0 flex justify-center items-center h-20"> {/* 固定容器高度 */}
      <div 
        style={{ width: `${settings.buttonWidth}px` }} 
        className="transition-all duration-300 flex justify-center overflow-hidden"
      >
          <RedButton 
            width={settings.buttonWidth} 
            label={settings.buttonWidth < 40 ? null : <Lock size={24} />}
            className="w-full"
          />
      </div>
  </div>
)}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="absolute inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 transform transition-all scale-100 animate-in fade-in zoom-in duration-200 border-4 border-gray-900">
            <div className="flex flex-col items-center text-center">
              <h3 className="text-xl font-bold text-gray-900 mb-2">{t.menu.confirmSettings}</h3>
              <div className="flex gap-3 w-full mt-4">
                <button 
                  onClick={cancelStartPinball}
                  className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors border-2 border-black"
                >
                  {t.menu.cancel}
                </button>
                <button 
                  onClick={confirmStartPinball}
                  className="flex-1 px-4 py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-xl transition-transform active:scale-95 border-2 border-black"
                >
                  {t.languageGame.confirm}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;