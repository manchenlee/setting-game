import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { Plus, Minus, ShieldAlert, Eye } from 'lucide-react';
import { translations } from '../translations';
import { AUDIO_ASSETS, AGE_GAME_ELEMENTS } from '../constants';
import { playGlobalSound } from '../audioManager';

const AgeGame: React.FC<GameProps> = ({ onComplete, currentSettings }) => {
  const currentYear = new Date().getFullYear();
  const [centerNumber, setCenterNumber] = useState(0);
  const [adultMode, setAdultMode] = useState(false);
  const [isContentRevealed, setIsContentRevealed] = useState(false);
  const [selectedElement, setSelectedElement] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const t = translations[currentSettings.currentLanguage].ageGame;
  const calculatedAge = currentYear - centerNumber;

  const getCenterNumberFont = () => {
    if (!adultMode) return 'font-dotgothic'; // Kids Mode 使用像素字體

    // Adult Mode 邏輯
    const lang = currentSettings.currentLanguage;
    if (lang === 'en') {
      return 'font-bodoni'; // 英文使用 Bodoni Moda
    } else {
      return 'font-shippori'; // 中日文使用 Shippori Mincho B1
    }
  };

  useEffect(() => {
    setIsContentRevealed(false);
  }, [adultMode]);

  const playSound = (key: keyof typeof AUDIO_ASSETS) => {
      playGlobalSound(key, currentSettings.volume);
  };

  const handleOperation = (op: 'add' | 'sub') => {
    playSound('FX_click');
    if (selectedElement === null) {
      setMessage(`${t.notSelectElementError}`);
      playSound('FX_error');
      return;
    }
    const val = AGE_GAME_ELEMENTS[selectedElement].value;
    setCenterNumber(prev => op === 'add' ? Math.min(prev + val, 999999) : Math.max(prev - val, 0));
    setMessage(null);
  };
  

  const handleVerify = () => {
    if (calculatedAge < 0) {
      setMessage(`${t.timePolice}`);
      playSound('FX_error');
      return;
    }
    if (!adultMode) {
      if (calculatedAge > 17) { setMessage(`${t.tooOld}`); playSound('FX_error'); return; }
    } else {
      if (calculatedAge < 18) { setMessage(`${t.tooYoung}`); playSound('FX_error'); return; }
      if (calculatedAge > 122) { setMessage(`${t.tooOld}`); playSound('FX_error'); return; }
    }
    playSound('FX_confirm');
    onComplete(true, { targetAge: calculatedAge });
  };

  return (
    <div ref={containerRef} className="flex flex-col md:flex-row w-full h-full bg-gray-50 overflow-hidden relative">
      <style>{`
        .font-dotgothic { font-family: 'DotGothic16', sans-serif; }
        .font-bodoni { font-family: 'Bodoni Moda', serif; font-weight: 900; }
        .font-shippori { font-family: 'Shippori Mincho B1', serif; font-weight: 800; }
      `}</style>
      
      {/* 左側：主要遊戲區 */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-0 overflow-hidden">
          {/* 頂部資訊列 */}
          <div className="flex w-full max-w-md items-center justify-between mb-4 shrink-0 px-2">
              <div className="px-3 py-1.5 rounded-full font-bold text-[min(3vw,14px)] flex items-center gap-2 bg-black text-white">
                <span>{t.target}: {adultMode ? '18 - 122' : '0 - 17'}</span>
              </div>
              <div className="flex items-center gap-2 scale-90 sm:scale-100">
                <span className={`text-xs font-bold ${!adultMode ? 'text-black' : 'text-gray-400'}`}>{t.kids}</span>
                <button onClick={() => { setAdultMode(!adultMode); playSound('FX_warp'); }} className={`w-10 h-6 rounded-full p-1 transition-colors duration-300 ${adultMode ? 'bg-black' : 'bg-gray-300'}`}>
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform duration-300 ${adultMode ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
                <span className={`text-xs font-bold ${adultMode ? 'text-black' : 'text-gray-400'}`}>{t.adult}</span>
              </div>
          </div>

          {/* 中央數字顯示區 */}
          <div className="flex-1 w-full max-w-[min(80vw,45vh)] flex flex-col justify-center min-h-0 mb-4">
              <div className="relative w-full aspect-square group mx-auto">
                  {adultMode && !isContentRevealed && (
                      <div className="absolute inset-0 z-10 bg-black/95 backdrop-blur-md rounded-[10%] flex flex-col items-center justify-center p-4 text-center border-4 border-black animate-in fade-in duration-300">
                          <ShieldAlert className="text-white mb-2" size="15%" />
                          <h3 className="text-white font-bold text-[min(4vw,20px)] mb-1">{t.contentWarning}</h3>
                          <button 
                            onClick={() => { 
                                setIsContentRevealed(true); 
                                playSound('FX_shy'); 
                            }} 
                            className="mt-4 flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-bold rounded-xl hover:bg-gray-200 transition-colors"
                          >
                            <Eye size={14} /> <span>{t.showContent}</span>
                          </button>
                      </div>
                  )}
                  
                  <div className={`
                            h-full w-full flex flex-col justify-center items-center rounded-[10%] 
                            border-[min(1vw,4px)] border-gray-900 shadow-inner transition-all duration-500
                            ${(adultMode && isContentRevealed) ? 'bg-pink-100' : 'bg-white'} 
                            ${adultMode && !isContentRevealed ? 'blur-md scale-95 opacity-50' : 'blur-0 scale-100 opacity-100'}
                        `}>
                        <p className={`text-[min(3vw,14px)] text-gray-400 font-bold tracking-widest uppercase mb-[2%] ${getCenterNumberFont()}`}>{t.birthYear}</p>
                        <p className={`text-[min(15vw,80px)] text-black leading-none transition-all duration-500 ${getCenterNumberFont()}`}>
                            {centerNumber}
                        </p>
                        
                        <div className={`h-[1%] w-1/3 my-[5%] rounded-full ${(adultMode && isContentRevealed) ? 'bg-black' : 'bg-gray-100'}`}></div>
                        <p className={`text-[min(4vw,20px)] text-gray-600 ${getCenterNumberFont()}`}>{t.age}: <span className={`font-bold text-[min(5vw,28px)] text-black ${getCenterNumberFont()}`}>{calculatedAge}</span></p>
                  </div>
              </div>
          </div>

          {/* 底部按鈕區 */}
          <div className="w-full max-w-md flex items-center gap-2 h-[10%] min-h-[48px] shrink-0">
            <div className="flex-1 h-full min-w-0">
                 {message && (
                    <div className="w-full h-full bg-red-50 text-red-600 px-3 rounded-full text-[min(2.8vw,12px)] font-bold flex items-center gap-2 border-2 border-red-200 animate-in fade-in slide-in-from-bottom-2">
                        <ShieldAlert size={14} className="shrink-0" /><span className="truncate">{message}</span>
                    </div>
                 )}
            </div>
            <button onClick={handleVerify} className="h-full bg-black text-white font-bold px-6 rounded-full text-[min(3.5vw,16px)] border-2 border-black">{t.verify}</button>
          </div>
      </div>

      {/* 右側 Sidebar：固定尺寸佈局 */}
      <div className="
        w-full md:w-28
        /* 當高度低於 800px 時，側邊欄加寬以容納兩列 */
        [@media(min-width:768px)_and_(max-height:800px)]:w-44
        bg-white border-t-2 md:border-t-0 md:border-l-2 border-gray-100 
        flex md:flex-col items-center p-2 md:py-6 gap-4 z-20 shadow-xl shrink-0
        transition-all duration-300 overflow-hidden
      ">
          
          {/* 元素選擇區：使用 Grid 控制列數 */}
          <div className="
            flex md:grid md:grid-cols-1
            /* 當高度低於 800px 時，切換為兩列並排 */
            [@media(min-width:768px)_and_(max-height:800px)]:grid-cols-2
            gap-3 flex-1 md:w-full items-center justify-items-center justify-center 
            overflow-x-auto md:overflow-y-visible no-scrollbar
          ">
             {AGE_GAME_ELEMENTS.map((el, idx) => (
                <button
                    key={idx}
                    onClick={() => { setSelectedElement(idx); playSound('FX_man'); }}
                    className={`relative shrink-0 transition-all duration-200 
                        w-14 h-14 rounded-full
                        ${selectedElement === idx 
                        ? 'ring-4 ring-black ring-offset-2 z-10 opacity-100' 
                        : 'opacity-80 hover:opacity-100'
                    }`}
                >
                    <img src={el.image} alt="" className="w-full h-full object-cover rounded-full shadow-md bg-gray-50" />
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-black text-white text-[14px] font-black px-1.5 py-0.5 rounded-full whitespace-nowrap">
                        {el.value}
                    </div>
                </button>
             ))}
          </div>

          {/* 分隔線：高度太低時隱藏以節省空間 */}
          <div className="hidden md:block [@media(max-height:500px)]:hidden w-12 h-0.5 bg-gray-200 rounded-full shrink-0"></div>

          <div className="flex md:flex-col [@media(min-width:768px)_and_(max-height:650px)]:flex-row gap-3 shrink-0">
            <button 
              onClick={() => handleOperation('sub')}
              className="w-12 h-12 rounded-xl bg-gray-100 text-black border-2 border-black hover:border-black flex items-center justify-center active:scale-95 transition-all"
            >
                <Minus size={24} strokeWidth={3} />
            </button>
            <button 
              onClick={() => handleOperation('add')}
              className="w-12 h-12 rounded-xl bg-black text-white border-2 border-black flex items-center justify-center active:scale-95 transition-all"
            >
                <Plus size={24} strokeWidth={3} />
            </button>
          </div>
      </div>
    </div>
  );
};

export default AgeGame;