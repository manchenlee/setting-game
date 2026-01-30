import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { Pause, Play } from 'lucide-react';
import { translations } from '../translations';
import { AUDIO_ASSETS, AUDIO_VOLUMES } from '../constants';
import { melodyData } from './melodyData'; 
import { playGlobalSound } from '../audioManager';

const visualNoiseData = Array.from({ length: melodyData.length }, () => Math.floor(Math.random() * 80) + 20);

const VolumeGame: React.FC<GameProps> = ({ onComplete, currentSettings }) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [sliderValue, setSliderValue] = useState(50); // 初始值
  const [error, setError] = useState<string | null>(null);
  const t = translations[currentSettings.currentLanguage].volumeGame;

  const [waveHeights, setWaveHeights] = useState<number[]>(new Array(20).fill(10));
  
  const requestRef = useRef<number | undefined>(undefined);
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(AUDIO_ASSETS.FX_vivaldi);
    audio.loop = false; 

    
    const itemVolume = AUDIO_VOLUMES.FX_vivaldi ?? 1.0;
    audio.volume = 0.5 * itemVolume; 
    
    // 處理音樂結束
    const handleEnded = () => {
        setIsPlaying(false);        
        audio.currentTime = 0;      
        
        const startValue = melodyData.length > 0 ? melodyData[0] : 50;
        setSliderValue(startValue); 
    };

    audio.addEventListener('ended', handleEnded);
    bgmRef.current = audio;

    if (isPlaying) {
        audio.play().catch(e => console.log("Autoplay prevented:", e));
    }

    return () => {
        audio.removeEventListener('ended', handleEnded);
        audio.pause();
        audio.currentTime = 0;
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []); // 只執行一次

  const animate = () => {
    if (!bgmRef.current) return;

    const currentTime = bgmRef.current.currentTime;
    const dataIndex = Math.floor(currentTime / 0.01);

    if (dataIndex < melodyData.length) {
        const targetValue = melodyData[dataIndex];
        setSliderValue(targetValue);

        const visualIndex = dataIndex % (visualNoiseData.length - 20);
        const newHeights = visualNoiseData.slice(visualIndex, visualIndex + 20).map(h => {
            return h * (targetValue / 100 + 0.2); 
        });
        setWaveHeights(newHeights);
    }
    
    if (isPlaying) {
        requestRef.current = requestAnimationFrame(animate);
    }
  };

  useEffect(() => {
    const audio = bgmRef.current;
    if (!audio) return;

    if (isPlaying) {
        audio.play().catch(e => console.log("Play failed", e));
        requestRef.current = requestAnimationFrame(animate);
    } else {
        audio.pause();
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }

    // Cleanup
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying]);

  useEffect(() => {
      if (bgmRef.current) {
          const baseVolume = sliderValue / 100;
          const itemVolume = AUDIO_VOLUMES.FX_vivaldi ?? 1.0;
          bgmRef.current.volume = Math.max(0, Math.min(1, baseVolume * itemVolume));
      }
  }, [sliderValue]);

  const playSound = (key: keyof typeof AUDIO_ASSETS) => {
      playGlobalSound(key, sliderValue); 
  };

  const togglePlay = () => {
    const nextState = !isPlaying;
    setIsPlaying(nextState);
    setError(null);
    playSound('FX_click');

    if (!nextState) {
        if (Math.floor(sliderValue) === 0) {
            setError("Cannot set volume to 0");
            playSound('FX_error');
        }
    }
  };

  const handleConfirm = () => {
      const val = Math.floor(sliderValue);
      
      if (val === 0) {
          setError("Invalid Setting: 0");
          playSound('FX_error');
      } else {
          playSound('FX_confirm');
          onComplete(true, { volume: val });
      }
  };

  return (
    <div className="w-full h-full bg-white text-gray-900 overflow-y-auto relative">
        <div className="flex flex-col items-center justify-start sm:justify-center min-h-full w-full py-4 px-4">
        <div className="flex items-end justify-center gap-1 h-32 w-64 mb-8">
          {waveHeights.map((h, i) => (
              <div 
                key={i} 
                className="w-2 bg-black rounded-t-sm transition-all duration-75 ease-linear opacity-80"
                style={{ height: `${isPlaying ? h : 10}%` }}
              />
          ))}
      </div>

      <div className="w-full max-w-lg px-8 mb-12">

  <div className="relative h-8 flex items-center"> 
    
    <div className="h-4 bg-gray-200 rounded-full w-full overflow-hidden shadow-inner border border-gray-300">
       <div 
          className="h-full bg-black transition-all duration-75 ease-linear"
          style={{ width: `${sliderValue}%` }}
       />
    </div>
    
    <div 
       className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full transition-all duration-75 ease-linear border-4 border-black z-10"
       style={{ left: `calc(${sliderValue}% - 16px)` }}
    ></div>

  </div>
  
  <div className="flex justify-between mt-4 text-gray-400 text-xs font-bold">
      <span>0%</span>
      <span className={`text-xl ${isPlaying ? 'text-gray-900' : 'text-black'}`}>
          {Math.floor(sliderValue)}%
      </span>
      <span>100%</span>
  </div>
</div>
      

      {error && (
          <div className="text-black font-bold mb-6 border-2 border-black bg-gray-100 px-4 py-2 rounded-lg animate-pulse flex items-center gap-2">
              <span className="text-lg">⚠️</span> {error}
          </div>
      )}

      {/* 控制按鈕區 */}
      {!isPlaying ? (
          <div className="flex gap-4">
               <button 
                onClick={togglePlay}
                className="w-16 h-16 rounded-full bg-gray-200 hover:bg-gray-300 border-2 border-black flex items-center justify-center transition-colors"
               >
                 <Play fill="black" className="ml-1 text-black" />
               </button>
               <button 
                onClick={handleConfirm}
                className="px-8 bg-black hover:bg-gray-800 text-white font-bold rounded-full transition-transform active:scale-95 border-2 border-black"
               >
                   {t.confirm}
               </button>
          </div>
      ) : (
        <div className="flex gap-4">
        <button 
            onClick={togglePlay}
            className="w-16 h-16 rounded-full bg-gray-200 hover:bg-gray-300 border-2 border-black flex items-center justify-center transition-colors"
        >
            <Pause fill="black" className="text-black" />
        </button>
        </div>
      )}
    </div>
    </div>
  );
};

export default VolumeGame;