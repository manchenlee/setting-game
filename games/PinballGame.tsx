import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { GameProps } from '../types';
import { Lock, Play } from 'lucide-react';
import { translations } from '../translations';
import { AUDIO_ASSETS } from '../constants';
import { playGlobalSound } from '../audioManager';

const PinballGame: React.FC<GameProps> = ({ currentSettings, onExit }) => {
  const t = translations[currentSettings.currentLanguage];
  
  // -- Game State --
  const [isExpanded, setIsExpanded] = useState(false);
  const [animationsEnabled, setAnimationsEnabled] = useState(false);
  const [physicsReady, setPhysicsReady] = useState(false);
  const [activatedFlippers, setActivatedFlippers] = useState<Set<string>>(new Set());
  const [isGoalActive, setIsGoalActive] = useState(false);
  const [gameHeight, setGameHeight] = useState(window.innerHeight); // 初始偵測視窗高度

  // -- Refs --
  const sceneRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const worldRef = useRef<Matter.World | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const renderRef = useRef<Matter.Render | null>(null); // 新增 Render Ref
  
  const flipperElementsRef = useRef<Record<string, HTMLDivElement | null>>({ d: null, f: null, j: null, k: null });
  const flipperBodiesRef = useRef<Record<string, Matter.Body>>({});
  const isGoalActiveRef = useRef(isGoalActive);

  // -- Constants --
  const GAME_WIDTH = 800;
  const FLIPPER_WIDTH = 240; 
  const FLIPPER_HEIGHT = 45; 
  const BALL_RADIUS = 14;

  const CAT_ENV = 0x0001;
  const CAT_FLIPPER = 0x0002;
  const CAT_OBSTACLE = 0x0004;
  const CAT_BALL = 0x0008;

  const getFlippersPositions = (h: number) => ({
      d: { x: 140, y: h * 0.2, align: 'left' },   // 頂層
      j: { x: GAME_WIDTH - 240, y: h * 0.38, align: 'right' },
      f: { x: 240, y: h * 0.56, align: 'left' },
      k: { x: GAME_WIDTH - 140, y: h * 0.74, align: 'right' } // 底層
  });

  const POSITIONS = getFlippersPositions(gameHeight);

  useEffect(() => {
    const handleResize = () => {
      setGameHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    isGoalActiveRef.current = isGoalActive;
  }, [isGoalActive]);

  useEffect(() => {
    if (activatedFlippers.size === 4) setIsGoalActive(true);
  }, [activatedFlippers]);

  useEffect(() => {
      const t0 = setTimeout(() => setAnimationsEnabled(true), 50);
      const t1 = setTimeout(() => setIsExpanded(true), 100);
      const t2 = setTimeout(() => {
          setPhysicsReady(true);
      }, 1350);

      return () => {
          clearTimeout(t0);
          clearTimeout(t1);
          clearTimeout(t2);
      };
  }, []);

  const playSound = (key: keyof typeof AUDIO_ASSETS) => {
    // Pinball is often loud and rapid, using cached audio is essential
    playGlobalSound(key, currentSettings.volume);
  };


  useEffect(() => {
    if (!physicsReady || !sceneRef.current) return;

    const Engine = Matter.Engine,
          Render = Matter.Render,
          Runner = Matter.Runner,
          Bodies = Matter.Bodies,
          Composite = Matter.Composite,
          Events = Matter.Events,
          Body = Matter.Body,
          Constraint = Matter.Constraint;

    const engine = Engine.create();
    engine.positionIterations = 8;
    engine.velocityIterations = 8;
    const world = engine.world;
    engine.gravity.y = 0.75; 
    
    engineRef.current = engine;
    worldRef.current = world;

    const wallOpts = { 
        isStatic: true, 
        render: { visible: false }, 
        label: 'wall',
        restitution: 0.9,
        friction: 0,       
        collisionFilter: { category: CAT_ENV, mask: CAT_BALL | CAT_FLIPPER }
    };

    // 牆壁位置與長度隨 gameHeight 動態調整 --
    const leftWall = Bodies.rectangle(0, gameHeight/2, 60, gameHeight * 2, wallOpts);
    const rightWall = Bodies.rectangle(GAME_WIDTH, gameHeight/2, 60, gameHeight * 2, wallOpts);
    const topWall = Bodies.rectangle(GAME_WIDTH / 2, -500, GAME_WIDTH, 1000, wallOpts);
    
    Composite.add(world, [leftWall, rightWall, topWall]);

    const goal = Bodies.rectangle(GAME_WIDTH/2, gameHeight - 25, currentSettings.buttonWidth, 60, {
        isStatic: true, isSensor: true, label: 'goal', render: { visible: false },
        collisionFilter: { category: CAT_ENV, mask: CAT_BALL }
    });
    Composite.add(world, goal);

    const createFlipper = (key: string) => {
        const config = POSITIONS[key as keyof typeof POSITIONS];
        const isLeft = config.align === 'left';
        const { x, y } = config;

        const flipper = Bodies.rectangle(x, y, FLIPPER_WIDTH, FLIPPER_HEIGHT, {
            label: `flipper_${key}`,
            chamfer: { radius: FLIPPER_HEIGHT / 2 },
            density: 5.0,
            render: { visible: false },
            collisionFilter: { category: CAT_FLIPPER, mask: CAT_BALL | CAT_ENV }
        });

        const hingeOffset = FLIPPER_WIDTH / 2 - 20;
        const hingeX = isLeft ? x - hingeOffset : x + hingeOffset;
        
        const constraint = Constraint.create({
            pointA: { x: hingeX, y: y },
            bodyB: flipper,
            pointB: { x: isLeft ? -hingeOffset : hingeOffset, y: 0 },
            stiffness: 1,
            length: 0,
            render: { visible: false }
        });

        const stopperX = isLeft ? x - 10 : x + 10;
        const stopper = Bodies.circle(stopperX, y + 40, 10, { 
            isStatic: true, render: { visible: false }, 
            collisionFilter: { category: CAT_ENV, mask: CAT_FLIPPER }
        });

        return { flipper, constraint, stopper };
    };

    ['d', 'f', 'k', 'j'].forEach(key => {
        const { flipper, constraint, stopper } = createFlipper(key);
        Composite.add(world, [flipper, constraint, stopper]);
        flipperBodiesRef.current[key] = flipper;
    });

    // 加入牆壁碰撞音效 (FX_click) --
    Events.on(engine, 'collisionStart', (event) => {
        event.pairs.forEach((pair) => {
            const labels = [pair.bodyA.label, pair.bodyB.label];
            if (labels.includes('ball')) {
                // 如果碰撞到標記為 wall 的物體
                if (labels.includes('wall')) {
                    playSound('FX_hitWall');
                }

                const fLabel = labels.find(l => l.startsWith('flipper_'));
                if (fLabel) {
                    const key = fLabel.split('_')[1];
                    setActivatedFlippers(prev => new Set(prev).add(key));
                    if (key === 'd') playSound('FX_language');
                    else if (key === 'f') playSound('FX_age');
                    else if (key === 'j') playSound('FX_buttonSize');
                    else if (key === 'k') playSound('FX_volume');
                }
                
                if (labels.includes('bumper')) {
                    playSound('FX_obstacle');
                }

                if (labels.includes('goal')) {
                    if (isGoalActiveRef.current) {
                        playSound('FX_complete');
                        document.dispatchEvent(new CustomEvent('pinball-goal'));
                    }
                }
            }
        });
    });

    Events.on(engine, 'beforeUpdate', () => {
        const bodies = flipperBodiesRef.current;
        const clamp = (body: Matter.Body, min: number, max: number) => {
            if (body.angle < min) { Body.setAngle(body, min); Body.setAngularVelocity(body, 0); }
            if (body.angle > max) { Body.setAngle(body, max); Body.setAngularVelocity(body, 0); }
        };
        ['d', 'f'].forEach(k => clamp(bodies[k], -0.6, 0.5));
        ['j', 'k'].forEach(k => clamp(bodies[k], -0.5, 0.6));
    });

    Events.on(engine, 'afterUpdate', () => {
        Object.keys(flipperBodiesRef.current).forEach(key => {
            const body = flipperBodiesRef.current[key];
            const el = flipperElementsRef.current[key];
            if (body && el) {
                el.style.transform = `translate(${body.position.x}px, ${body.position.y}px) rotate(${body.angle}rad)`;
            }
        });
    });

    const runner = Runner.create();
    const render = Render.create({
        element: sceneRef.current,
        engine: engine,
        options: {
            width: GAME_WIDTH,
            height: gameHeight,
            wireframes: false,
            background: 'transparent',
            pixelRatio: window.devicePixelRatio
        }
    });

    Runner.run(runner, engine);
    Render.run(render);
    runnerRef.current = runner;
    renderRef.current = render;

    spawnPegboard(world);
    spawnBall(world);
    const interval = setInterval(() => checkRespawn(world), 1000);

    return () => {
        clearInterval(interval);
        Runner.stop(runner);
        Render.stop(render);
        Engine.clear(engine);
        if (render.canvas) render.canvas.remove();
    };
  }, [physicsReady, gameHeight]);

  const spawnPegboard = (world: Matter.World) => {
      const obstacles: Matter.Body[] = [];
      const startY = 80;
      const spacingY = 100; 
      const bottomPadding = 50; 
      
      const availableHeight = gameHeight - startY - bottomPadding;
      const rows = Math.floor(availableHeight / spacingY); 

      for (let r = 0; r < rows; r++) {
          const cols = r % 2 === 0 ? 5 : 4; 
          const y = startY + r * spacingY; 
          
          for (let c = 0; c < cols; c++) {
              const spacingX = 140; 
              const totalWidth = (cols - 1) * spacingX;
              const startX = (GAME_WIDTH - totalWidth) / 2;
              const x = startX + c * spacingX;
              
              obstacles.push(Matter.Bodies.circle(x, y, 5, { 
                  isStatic: true, 
                  label: 'bumper', 
                  restitution: 1.2, 
                  render: { fillStyle: '#9ca3af' },
                  collisionFilter: { category: CAT_OBSTACLE, mask: CAT_BALL } 
              }));
          }
      }
      Matter.Composite.add(world, obstacles);
  };

  const spawnBall = (world: Matter.World) => {
    playSound('FX_whoosh');
    const centerOffset = 100;
    const spawnWidth = 200;
    const centerX = GAME_WIDTH / 2;

    const isLeft = Math.random() < 0.5;
    
    let x;
    if (isLeft) {
        // 左側區域：從 (中心 - offset - spawnWidth) 到 (中心 - offset)
        x = centerX - centerOffset - (Math.random() * spawnWidth);
    } else {
        // 右側區域：從 (中心 + offset) 到 (中心 + offset + spawnWidth)
        x = centerX + centerOffset + (Math.random() * spawnWidth);
    }

    const ball = Matter.Bodies.circle(x, 50, BALL_RADIUS, {
        label: 'ball', 
        restitution: 0.6, 
        frictionAir: 0.02, 
        density: 0.05, 
        render: { fillStyle: 'black' },
        collisionFilter: { category: CAT_BALL, mask: CAT_ENV | CAT_FLIPPER | CAT_OBSTACLE }
    });
    Matter.Composite.add(world, ball);
};

  const checkRespawn = (world: Matter.World) => {
      const balls = Matter.Composite.allBodies(world).filter(b => b.label === 'ball');
      balls.forEach(b => {
         if (b.position.y > gameHeight + 100) Matter.Composite.remove(world, b);
      });
      if (balls.length === 0 || balls.every(b => b.position.y > gameHeight + 100)) {
           spawnBall(world);
      }
  };

  useEffect(() => {
    const handleGoal = () => { if (isGoalActiveRef.current) onExit(); };
    document.addEventListener('pinball-goal', handleGoal);
    return () => document.removeEventListener('pinball-goal', handleGoal);
  }, [onExit]);

  const handleInput = (key: string) => {
    if (!physicsReady) return; 
    const body = flipperBodiesRef.current[key];
    if (body) {
        const isLeft = key === 'd' || key === 'f';
        Matter.Body.setAngularVelocity(body, isLeft ? -0.35 : 0.35); 
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => handleInput(e.key.toLowerCase());
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [physicsReady]);

  const flipperItems = [
      { key: 'd', label: t.menu.languageSetting, startIdx: 0 },
      { key: 'j', label: t.menu.buttonSizeSetting, startIdx: 1 }, 
      { key: 'f', label: t.menu.ageVerification, startIdx: 2 },
      { key: 'k', label: t.menu.volumeSetting, startIdx: 3 },    
  ];

  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-50 overflow-hidden relative">
      <div 
        className={`
            relative bg-gray-50 border-l-4 border-r-4 border-gray-900 
            shadow-2xl overflow-hidden flex flex-col items-center
            ${(animationsEnabled && !physicsReady) ? 'transition-all duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]' : ''}
        `}
        style={{
            width: '100%',
            maxWidth: '800px', 
            height: isExpanded ? '100vh' : '70vh', 
            borderTopWidth: isExpanded ? '0px' : '4px',
            borderBottomWidth: isExpanded ? '0px' : '4px',
            borderTopColor: '#111827',
            borderBottomColor: '#111827',
            borderRadius: isExpanded ? '0px' : '1.5rem',
        }}
      >

        {/* Physics Canvas */}
        <div ref={sceneRef} className="absolute top-0 left-0 right-0 z-10 pointer-events-none flex justify-center" style={{ height: `${gameHeight}px` }} />

        <div className="absolute inset-0 z-20 pointer-events-none w-full h-full">
            {flipperItems.map((item) => {
                const isActive = activatedFlippers.has(item.key);
                const pos = POSITIONS[item.key as keyof typeof POSITIONS];
                
                const startTop = `${20 + item.startIdx * 15}%`; 
                const startLeft = '50%';
                const startWidth = '90%'; 
                
                const endTop = `${pos.y}px`;
                const endLeft = `${pos.x}px`;
                const endWidth = `${FLIPPER_WIDTH}px`;

                const style: React.CSSProperties = physicsReady ? {} : {
                    top: isExpanded ? endTop : startTop,
                    left: isExpanded ? endLeft : startLeft,
                    width: isExpanded ? endWidth : startWidth,
                    height: isExpanded ? `${FLIPPER_HEIGHT}px` : '60px',
                    marginLeft: isExpanded ? `-${FLIPPER_WIDTH/2}px` : '-45%',
                    marginTop: isExpanded ? `-${FLIPPER_HEIGHT/2}px` : '-30px',
                };

                return (
                    <div
                        key={item.key}
                        ref={el => { flipperElementsRef.current[item.key] = el; }}
                        onPointerDown={() => handleInput(item.key)}
                        className={`
                            absolute flex items-center justify-between px-4 border-2
                            shadow-md select-none
                            ${(animationsEnabled && !physicsReady) ? 'transition-all duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]' : ''}
                            ${isExpanded ? 'rounded-full border-b-2' : 'rounded-none border-b-4'} 
                            ${physicsReady ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}
                        `}
                        style={{
                            backgroundColor: isActive ? '#000' : '#fff',
                            borderColor: isActive ? '#ef4444' : '#1f2937',
                            color: isActive ? '#fff' : '#1f2937',
                            //boxShadow: isActive ? '0 0 15px #ef4444' : '0 2px 4px rgba(0,0,0,0.1)',
                            ...style,
                            width: `${FLIPPER_WIDTH}px`,
                            height: `${FLIPPER_HEIGHT}px`,
                            marginTop: `-${FLIPPER_HEIGHT/2}px`,
                            marginLeft: `-${FLIPPER_WIDTH/2}px`
                        }}
                    >
                         <span className={`font-bold truncate mr-1 uppercase tracking-tighter ${isExpanded ? 'text-[10px]' : 'text-xl'}`}>
                            {item.label}
                         </span>
                         <span className={`font-black px-1.5 py-0.5 rounded border ${isExpanded ? 'text-xs' : 'text-lg opacity-0'} ${isActive ? 'bg-white text-black border-transparent' : 'bg-gray-100 border-gray-300'}`}>
                            {item.key.toUpperCase()}
                         </span>
                    </div>
                );
            })}

            <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 mb-4 pointer-events-auto`}>
                <div 
                    className={`
                        h-[50px] rounded-full shadow-xl flex items-center justify-center transition-all duration-300 border-b-4 cursor-not-allowed
                        ${isGoalActive 
                            ? 'bg-red-600 border-red-800 text-white cursor-pointer hover:bg-red-700 active:scale-95' 
                            : 'bg-red-600 border-red-800 text-white cursor-not-allowed'
                        }
                    `}
                    style={{ width: `${currentSettings.buttonWidth}px` }}
                >
                    {isGoalActive ? (
                        <div className="flex items-center gap-2 font-black text-xl tracking-widest uppercase">
                            {currentSettings.buttonWidth < 80 ? null : (<><Play fill="currentColor" /> {t.menu.startGame}</>)}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 font-bold tracking-widest uppercase">
                            {currentSettings.buttonWidth < 40 ? null : <Lock size={24} />}
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default PinballGame;