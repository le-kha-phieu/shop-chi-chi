'use client';

import { useEffect, useRef, useState } from 'react';

import { DEFAULT_SETTINGS } from '@/lib/types';

const PET_POS_KEY = 'cute_warm_pet_pos_v2';

export default function ShibaPet({
  visible,
  quotes,
  cheerMessage,
  cheerSeq,
  resetSeq,
  onCustomYChange,
}: {
  visible: boolean;
  quotes?: string[];
  cheerMessage: string;
  cheerSeq: number;
  resetSeq: number;
  onCustomYChange: (hasCustom: boolean) => void;
}) {
  const activeQuotes = quotes && quotes.length > 0 ? quotes : DEFAULT_SETTINGS.petQuotes;
  const quotesRef = useRef<string[]>(activeQuotes);
  quotesRef.current = activeQuotes;

  const actorRef = useRef<HTMLDivElement | null>(null);
  const [bubble, setBubble] = useState(activeQuotes[0]);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isHeld, setIsHeld] = useState(false);
  const [jumping, setJumping] = useState(false);
  const quoteIdxRef = useRef(0);

  const stateRef = useRef({
    x: 24,
    y: 520,
    dir: 1,
    speed: 1.05,
    isDragging: false,
    hasMoved: false,
    offsetX: 0,
    offsetY: 0,
    customY: false,
  });

  useEffect(() => {
    const st = stateRef.current;
    st.y = Math.max(80, window.innerHeight - 96);
    try {
      const saved = JSON.parse(localStorage.getItem(PET_POS_KEY) || 'null');
      if (saved && typeof saved.y === 'number') {
        st.y = Math.min(Math.max(64, saved.y), window.innerHeight - 86);
        st.customY = true;
        onCustomYChange(true);
      }
    } catch {
      // ignore
    }

    const applyPos = () => {
      if (!actorRef.current) return;
      actorRef.current.style.left = `${st.x}px`;
      actorRef.current.style.top = `${st.y}px`;
    };
    applyPos();

    let rafId = 0;
    const loop = () => {
      if (visible && !st.isDragging) {
        const maxX = Math.max(20, window.innerWidth - 96);
        st.x += st.speed * st.dir;
        if (st.x >= maxX) {
          st.x = maxX;
          st.dir = -1;
          setFacingLeft(true);
        } else if (st.x <= 12) {
          st.x = 12;
          st.dir = 1;
          setFacingLeft(false);
        }
        applyPos();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const onMove = (clientX: number, clientY: number) => {
      if (!st.isDragging) return;
      const nextX = Math.min(Math.max(4, clientX - st.offsetX), window.innerWidth - 84);
      const nextY = Math.min(Math.max(64, clientY - st.offsetY), window.innerHeight - 80);
      if (Math.abs(nextX - st.x) > 3 || Math.abs(nextY - st.y) > 3) {
        st.hasMoved = true;
        if (nextX < st.x) {
          st.dir = -1;
          setFacingLeft(true);
        } else if (nextX > st.x) {
          st.dir = 1;
          setFacingLeft(false);
        }
      }
      st.x = nextX;
      st.y = nextY;
      applyPos();
    };

    const onEnd = () => {
      if (!st.isDragging) return;
      st.isDragging = false;
      setIsHeld(false);
      if (!st.hasMoved) {
        const list = quotesRef.current;
        quoteIdxRef.current = (quoteIdxRef.current + 1) % list.length;
        setBubble(list[quoteIdxRef.current]);
        setJumping(false);
        setTimeout(() => setJumping(true), 10);
      } else {
        st.customY = true;
        onCustomYChange(true);
        try {
          localStorage.setItem(PET_POS_KEY, JSON.stringify({ y: st.y }));
        } catch {
          // ignore
        }
        setBubble('Chỗ mới êm quá gâu! ✨');
      }
    };

    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    };
    const handleResize = () => {
      if (!st.customY) st.y = Math.max(80, window.innerHeight - 96);
      else st.y = Math.min(Math.max(64, st.y), window.innerHeight - 86);
      st.x = Math.min(st.x, Math.max(12, window.innerWidth - 96));
      applyPos();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('resize', handleResize);

    const timer = setInterval(() => {
      if (!visible || st.isDragging) return;
      const list = quotesRef.current;
      quoteIdxRef.current = (quoteIdxRef.current + 1) % list.length;
      setBubble(list[quoteIdxRef.current]);
    }, 6500);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(timer);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('resize', handleResize);
    };
  }, [visible, onCustomYChange]);

  useEffect(() => {
    if (!cheerSeq || !cheerMessage) return;
    setBubble(cheerMessage);
    setJumping(false);
    const t = setTimeout(() => setJumping(true), 10);
    return () => clearTimeout(t);
  }, [cheerSeq, cheerMessage]);

  useEffect(() => {
    if (!resetSeq) return;
    const st = stateRef.current;
    st.customY = false;
    st.y = Math.max(80, window.innerHeight - 96);
    try {
      localStorage.removeItem(PET_POS_KEY);
    } catch {
      // ignore
    }
    onCustomYChange(false);
    if (actorRef.current) actorRef.current.style.top = `${st.y}px`;
    setBubble('Về lại đường mòn quen thuộc rồi! 🐕');
    setJumping(false);
    const t = setTimeout(() => setJumping(true), 10);
    return () => clearTimeout(t);
  }, [resetSeq, onCustomYChange]);

  const startDrag = (clientX: number, clientY: number) => {
    const st = stateRef.current;
    st.isDragging = true;
    st.hasMoved = false;
    const rect = actorRef.current?.getBoundingClientRect();
    if (rect) {
      st.offsetX = clientX - rect.left;
      st.offsetY = clientY - rect.top;
    }
    setIsHeld(true);
    setBubble('Đang bế đi chơi nè~ 🐾');
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      <div
        ref={actorRef}
        onMouseDown={(e) => {
          e.preventDefault();
          startDrag(e.clientX, e.clientY);
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) startDrag(t.clientX, t.clientY);
        }}
        title="Kéo thả để bế bé Cún đi chỗ khác hoặc chạm nhẹ để bé nhảy!"
        className={`fixed flex flex-col items-center pointer-events-auto select-none touch-none ${
          isHeld ? 'cursor-grabbing z-50 drop-shadow-xl' : 'cursor-grab z-40'
        }`}
      >
        <div className="bg-cardbg border-[1.5px] border-latte text-cocoa text-[10px] sm:text-[11px] font-bold px-2.5 sm:px-3 py-1 rounded-full whitespace-nowrap max-w-[200px] sm:max-w-[320px] overflow-hidden text-ellipsis shadow-sm mb-1">
          {bubble}
        </div>
        <div className={jumping ? 'shiba-jumping' : ''} onAnimationEnd={() => setJumping(false)}>
          <svg
            className={`shiba-sprite w-[58px] h-[50px] sm:w-[74px] sm:h-[64px] drop-shadow-sm ${facingLeft ? 'face-left' : ''} ${isHeld ? 'is-held' : ''}`}
            viewBox="0 0 80 68"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <ellipse cx="38" cy="60" rx="22" ry="3.2" fill="#4A3525" opacity="0.12" />
            <path className="shiba-tail" d="M17 36 C9 32, 8 22, 15 21 C20 20, 21 27, 18 33" stroke="#E07A38" strokeWidth="5.5" strokeLinecap="round" />
            <g className="shiba-hip-back">
              <rect x="20" y="38" width="8.5" height="10" rx="4.2" fill="#C96426" />
              <rect x="21.2" y="45" width="6.2" height="10.5" rx="3.1" fill="#C96426" />
              <ellipse cx="25" cy="56" rx="4.4" ry="2.6" fill="#F5E6D3" />
            </g>
            <g className="shiba-shoulder-back">
              <rect x="41.5" y="38" width="8" height="10" rx="4" fill="#C96426" />
              <rect x="42.5" y="45" width="6" height="10.5" rx="3" fill="#C96426" />
              <ellipse cx="46.2" cy="56" rx="4.2" ry="2.6" fill="#F5E6D3" />
            </g>
            <g className="shiba-body-bob">
              <rect x="17" y="29" width="38" height="19.5" rx="9.7" fill="#F28444" />
              <path d="M26 46.5 C34 48.5, 44 47.5, 51 43.5 L49 38.5 C41 41.5, 31 41.5, 25 40.5 Z" fill="#FFF8EE" />
              <rect x="39" y="27" width="12" height="4.5" rx="2.2" fill="#7C4D2B" />
              <circle cx="49" cy="30" r="2.2" fill="#FBBF24" />
              <polygon points="44,19 47,8 53,17" fill="#E07A38" />
              <circle cx="54" cy="23" r="13.5" fill="#F28444" />
              <path d="M45 25 C45 20, 63 20, 66 25 C67 31, 60 35, 53 35 C47 35, 44 30, 45 25 Z" fill="#FFF8EE" />
              <polygon className="shiba-ear" points="49,16 54,5 59,15" fill="#F28444" />
              <polygon className="shiba-ear" points="51,15 54,8 57,14" fill="#FDECE2" />
              <circle cx="58" cy="21.5" r="2" fill="#3D2817" />
              <circle cx="58.7" cy="20.8" r="0.7" fill="#FFFFFF" />
              <ellipse cx="65.5" cy="24.5" rx="2.3" ry="1.8" fill="#3D2817" />
              <circle cx="55.5" cy="25.5" r="2.2" fill="#F99B7D" opacity="0.75" />
              <path d="M61 27.5 Q63 29.5 65 27.5" stroke="#3D2817" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            <g className="shiba-hip-front">
              <rect x="24" y="38.5" width="9.5" height="10.5" rx="4.7" fill="#F28444" />
              <rect x="25.5" y="45.5" width="6.6" height="11" rx="3.3" fill="#F28444" />
              <ellipse cx="29.6" cy="57" rx="4.8" ry="2.9" fill="#FFF8EE" />
              <circle cx="29.6" cy="57.3" r="1.2" fill="#F9A88C" />
            </g>
            <g className="shiba-shoulder-front">
              <rect x="46" y="38.5" width="8.5" height="10.5" rx="4.2" fill="#F28444" />
              <rect x="47" y="45.5" width="6.4" height="11" rx="3.2" fill="#F28444" />
              <ellipse cx="51" cy="57" rx="4.6" ry="2.9" fill="#FFF8EE" />
              <circle cx="51" cy="57.3" r="1.2" fill="#F9A88C" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
