import React, { useEffect, useRef, useState, useLayoutEffect, useCallback } from 'react';
import { GameProps, Language } from '../types';
import { Check } from 'lucide-react';
import { translations } from '../translations';
import { AUDIO_ASSETS, AUDIO_VOLUMES } from '../constants';
import { playGlobalSound } from '../audioManager';

const LANGUAGE_OPTIONS: { label: string; code: Language }[] = [
    { label: '繁體中文', code: 'zh-TW' },
    { label: '简体中文', code: 'zh-CN' },
    { label: 'English', code: 'en' },
    { label: '日本語', code: 'ja' },
    { label: '🤡', code: 'emoji' }
];

const WINNER_INDEX = 2; 
const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
const COLUMNS = 5;
const ROWS = 6; 
const PADDING_Y = 20;
const SPEED = 0.008;

const LanguageGame: React.FC<GameProps> = ({ onComplete, currentSettings, onUpdateSettings }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [ladder, setLadder] = useState<{ col: number; row: number }[]>([]);
    const [winningStartIndex, setWinningStartIndex] = useState<number | null>(null);
    const [allPaths, setAllPaths] = useState<{x: number, y: number}[][]>([]);
    const [progress, setProgress] = useState(0);
    const [previewLanguage, setPreviewLanguage] = useState<Language>(currentSettings.currentLanguage);
    let prevComfirmLanguage = currentSettings.currentLanguage;
    const isConfirmed = useRef(false);
    
    const drumRollRef = useRef<HTMLAudioElement | null>(null);
    const hasPlayedFinishSound = useRef(false);
    const t = translations[previewLanguage].languageGame;

    const playSound = (key: keyof typeof AUDIO_ASSETS) => {
          playGlobalSound(key, currentSettings.volume);
    };

    const calculatePathsFromStructure = useCallback((currentLadder: typeof ladder, width: number, height: number) => {
        if (width === 0 || height === 0) return;

        const colWidth = width / COLUMNS;
        const drawHeight = height - (PADDING_Y * 2);
        const rowHeight = drawHeight / (ROWS + 1);

        const calculatedPaths: {x: number, y: number}[][] = [];
        let winnerStart = 0;

        for (let startCol = 0; startCol < COLUMNS; startCol++) {
            let curCol = startCol;
            let curX = curCol * colWidth + colWidth / 2;
            const path = [{x: curX, y: 0}];
            
            for(let r=0; r < ROWS; r++) {
                const bridgeY = PADDING_Y + (r + 1) * rowHeight;
                path.push({x: curX, y: bridgeY});
                const bridgeRight = currentLadder.find(b => b.row === r && b.col === curCol);
                const bridgeLeft = currentLadder.find(b => b.row === r && b.col === curCol - 1);
                
                if (bridgeRight) {
                    curCol += 1;
                    curX = curCol * colWidth + colWidth / 2;
                    path.push({x: curX, y: bridgeY});
                } else if (bridgeLeft) {
                    curCol -= 1;
                    curX = curCol * colWidth + colWidth / 2;
                    path.push({x: curX, y: bridgeY});
                }
            }
            path.push({x: curX, y: height});
            calculatedPaths.push(path);
            if (curCol === WINNER_INDEX) winnerStart = startCol;
        }
        setAllPaths(calculatedPaths);
        setWinningStartIndex(winnerStart);
    }, []);

    const generateNewGame = useCallback(() => {
        const bridges: { col: number; row: number }[] = [];
        const bridgeMap = new Set<string>();
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLUMNS - 1; c++) {
                if (Math.random() > 0.5 && !bridgeMap.has(`${c-1}-${r}`)) {
                    bridges.push({ col: c, row: r });
                    bridgeMap.add(`${c}-${r}`);
                }
            }
        }
        
        setLadder(bridges);
        setProgress(0);
        hasPlayedFinishSound.current = false;

        if (containerRef.current) {
            calculatePathsFromStructure(bridges, containerRef.current.clientWidth, containerRef.current.clientHeight);
        }
    }, [calculatePathsFromStructure]);

    useLayoutEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver((entries) => {
            const { width, height } = entries[0].contentRect;
            if (width > 0 && height > 0) {
                setLadder(currentLadder => {
                    if (currentLadder.length > 0) {
                        calculatePathsFromStructure(currentLadder, width, height);
                    }
                    return currentLadder;
                });
            }
        });

        observer.observe(containerRef.current);
        
        generateNewGame();

        return () => observer.disconnect();
    }, [generateNewGame, calculatePathsFromStructure]);

    useEffect(() => {
        drumRollRef.current = new Audio(AUDIO_ASSETS.FX_drumRoll);
        drumRollRef.current.loop = true;
        return () => {
            drumRollRef.current?.pause();
            drumRollRef.current = null;
            if (!isConfirmed.current) onUpdateSettings?.({ currentLanguage: prevComfirmLanguage });
        };
    }, []);

    const toggleDrumRoll = (shouldPlay: boolean) => {
        if (!drumRollRef.current) return;
        const baseVolume = currentSettings.volume / 100;
        drumRollRef.current.volume = baseVolume * (AUDIO_VOLUMES['FX_drumRoll'] ?? 1.0);
        if (shouldPlay && drumRollRef.current.paused) drumRollRef.current.play().catch(() => {});
        else if (!shouldPlay && !drumRollRef.current.paused) {
            drumRollRef.current.pause();
            drumRollRef.current.currentTime = 0;
        }
    };

    useEffect(() => {
        if (winningStartIndex === null || allPaths.length === 0 || progress >= 1) {
            if (progress >= 1) {
                toggleDrumRoll(false);
                if (!hasPlayedFinishSound.current) {
                    playGlobalSound('FX_bonk', currentSettings.volume);
                    hasPlayedFinishSound.current = true;
                    const winnerLangCode = LANGUAGE_OPTIONS[winningStartIndex!].code;
                    setPreviewLanguage(winnerLangCode);
                    onUpdateSettings?.({ currentLanguage: winnerLangCode });
                }
            }
            return;
        }

        toggleDrumRoll(true);
        const frame = requestAnimationFrame(() => setProgress(p => Math.min(p + SPEED, 1)));
        return () => cancelAnimationFrame(frame);
    }, [progress, winningStartIndex, allPaths, currentSettings.volume, onUpdateSettings]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container || allPaths.length === 0) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = container.clientWidth;
        const height = container.clientHeight;
        canvas.width = width;
        canvas.height = height;

        const colWidth = width / COLUMNS;
        const rowHeight = (height - (PADDING_Y * 2)) / (ROWS + 1);

        ctx.clearRect(0, 0, width, height);

        ctx.lineWidth = 2;
        ctx.strokeStyle = '#f3f4f6';
        for (let i = 0; i < COLUMNS; i++) {
            const x = colWidth * i + colWidth / 2;
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }

        ctx.lineWidth = 4;
        ctx.strokeStyle = '#d1d5db';
        ladder.forEach(bridge => {
            const x1 = bridge.col * colWidth + colWidth / 2;
            const x2 = (bridge.col + 1) * colWidth + colWidth / 2;
            const y = PADDING_Y + (bridge.row + 1) * rowHeight;
            ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
        });

        allPaths.forEach((points, pathIndex) => {
            let totalLength = 0;
            const segmentLengths = [];
            for(let i=1; i<points.length; i++) {
                const len = Math.hypot(points[i].x - points[i-1].x, points[i].y - points[i-1].y);
                segmentLengths.push(len);
                totalLength += len;
            }

            const drawLength = totalLength * progress;
            let currentDrawn = 0;
            ctx.lineWidth = 6;
            ctx.strokeStyle = COLORS[pathIndex];
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);

            let lastPoint = { x: points[0].x, y: points[0].y };

            for(let i=0; i<segmentLengths.length; i++) {
                const segLen = segmentLengths[i];
                if (currentDrawn + segLen < drawLength) {
                    ctx.lineTo(points[i+1].x, points[i+1].y);
                    currentDrawn += segLen;
                    lastPoint = { x: points[i+1].x, y: points[i+1].y };
                } else {
                    const ratio = (drawLength - currentDrawn) / segLen;
                    lastPoint = {
                        x: points[i].x + (points[i+1].x - points[i].x) * ratio,
                        y: points[i].y + (points[i+1].y - points[i].y) * ratio
                    };
                    ctx.lineTo(lastPoint.x, lastPoint.y);
                    break;
                }
            }
            ctx.stroke();

            ctx.fillStyle = COLORS[pathIndex];
            ctx.beginPath(); ctx.arc(lastPoint.x, lastPoint.y, 8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        });
    }, [allPaths, progress, ladder]);

    const handleConfirm = () => {
        isConfirmed.current = true;
        playSound('FX_confirm');
        onComplete(true, { currentLanguage: previewLanguage })
    };

    return (
        <div className="flex flex-col items-center w-full h-full bg-white p-4 overflow-hidden">
            <div className="flex-1 w-full max-w-4xl flex flex-col min-h-0">
                <div className="flex justify-between w-full h-12 shrink-0">
                    {LANGUAGE_OPTIONS.map((lang, idx) => {
                        const isWinner = progress >= 1 && idx === winningStartIndex;
                        return (
                            <div key={idx} className="w-1/5 px-1">
                                <div 
                                    className={`w-full h-full flex items-center justify-center text-sm font-black rounded-full transition-all duration-300 ${isWinner ? 'text-white scale-105' : 'bg-white text-gray-800 border-gray-300'}`}
                                    style={isWinner ? { backgroundColor: COLORS[idx], borderColor: COLORS[idx] } : {}}
                                >
                                    {lang.label}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div ref={containerRef} className="flex-1 w-full relative bg-gray-50/50 rounded-2xl border-4 border-gray-900 my-2 overflow-hidden">
                    <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
                </div>

                <div className="flex justify-between w-full h-8 shrink-0">
                    {Array(5).fill(null).map((_, idx) => (
                        <div key={idx} className="w-1/5 flex items-center justify-center">
                            {idx === WINNER_INDEX ? <Check size={32} strokeWidth={4} className="text-black" /> : <div className="w-3 h-3 bg-gray-200 rounded-full" />}
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-center gap-4 h-12 shrink-0 w-full">
                {progress < 1 ? (
                    <button onClick={() => setProgress(1)} className="flex items-center justify-center gap-2 px-10 h-full bg-black text-white rounded-full font-black hover:bg-gray-800 transition-all text-lg active:scale-95">
                        {t.skip}
                    </button>
                ) : (
                    <div className="flex gap-4 h-full">
                        <button onClick={generateNewGame} className="flex items-center justify-center gap-2 border-2 border-black px-10 h-full bg-gray-100 text-gray-900 rounded-full font-black hover:bg-gray-200 transition-all text-lg">{t.retry}</button>
                        <button onClick={handleConfirm} className="flex items-center justify-center gap-2 px-12 h-full bg-black text-white rounded-full font-black hover:bg-gray-800 transition-all text-lg">{t.confirm}</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LanguageGame;