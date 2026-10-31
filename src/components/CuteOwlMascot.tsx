import React, { useState, useEffect } from 'react';

export type OwlEmotion = 'idle' | 'thinking' | 'happy' | 'sad' | 'waving';

interface CuteOwlMascotProps {
  emotion?: OwlEmotion;
  size?: number;
  className?: string;
  showTeacherGlasses?: boolean;
  showMortarboard?: boolean;
  isWaving?: boolean;
  isWinking?: boolean;
  isSpeaking?: boolean;
  onMascotClick?: () => void;
}

export const CuteOwlMascot: React.FC<CuteOwlMascotProps> = ({
  emotion = 'idle',
  size = 120,
  className = '',
  showTeacherGlasses = true,
  showMortarboard = true,
  isWaving = false,
  isWinking = false,
  isSpeaking = false,
  onMascotClick,
}) => {
  const [blink, setBlink] = useState(false);
  const [internalWink, setInternalWink] = useState(false);
  const [isBeakOpen, setIsBeakOpen] = useState(false);
  const activeWaving = emotion === 'waving' || isWaving;

  // Periodic natural multi-frame blinking fallback
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 160);
    }, 3800);

    const winkInterval = setInterval(() => {
      if (Math.random() > 0.4 && !activeWaving && emotion === 'idle') {
        setInternalWink(true);
        setTimeout(() => setInternalWink(false), 450);
      }
    }, 7500);

    return () => {
      clearInterval(blinkInterval);
      clearInterval(winkInterval);
    };
  }, [activeWaving, emotion]);

  // Speaking mouth movement animation
  useEffect(() => {
    if (!isSpeaking) {
      setIsBeakOpen(false);
      return;
    }
    const talkInterval = setInterval(() => {
      setIsBeakOpen((prev) => !prev);
    }, 180);
    return () => clearInterval(talkInterval);
  }, [isSpeaking]);

  const activeWink = isWinking || internalWink;

  return (
    <div
      onClick={onMascotClick}
      className={`relative inline-flex items-center justify-center select-none group/mascot ${className}`}
      style={{ width: size, height: size * 1.18 }}
    >
      {/* Background Soft Ambient Glow */}
      <div
        className={`absolute inset-0 rounded-full blur-xl transition-all duration-500 pointer-events-none ${
          emotion === 'happy' || activeWaving
            ? 'bg-amber-400/35 scale-115'
            : emotion === 'thinking'
            ? 'bg-indigo-500/30 scale-105'
            : emotion === 'sad'
            ? 'bg-blue-600/20 scale-95'
            : 'bg-indigo-600/25 group-hover/mascot:bg-indigo-500/40 group-hover/mascot:scale-110'
        }`}
      />

      {/* Floating Sparkles & Hearts for Happy / Waving / Thinking */}
      {(emotion === 'happy' || activeWaving) && (
        <>
          <div className="absolute -top-3 -right-2 text-amber-300 text-lg animate-bounce pointer-events-none drop-shadow-md">
            ✨
          </div>
          <div className="absolute top-2 -left-3 text-pink-400 text-base animate-pulse pointer-events-none" style={{ animationDelay: '0.3s' }}>
            💖
          </div>
          <div className="absolute -bottom-1 -right-2 text-yellow-300 text-sm animate-ping pointer-events-none">
            ⭐
          </div>
        </>
      )}

      {emotion === 'thinking' && (
        <div className="absolute -top-5 -right-2 flex items-center gap-1 animate-pulse pointer-events-none">
          <span className="text-amber-300 text-xl font-bold drop-shadow">💡</span>
          <span className="text-xs text-indigo-300 font-extrabold bg-slate-900/95 px-2 py-0.5 rounded-full border border-indigo-500/50 shadow-md">
            ?
          </span>
        </div>
      )}

      {emotion === 'sad' && (
        <div className="absolute top-0 right-1 text-blue-400 text-sm animate-pulse pointer-events-none">
          💧
        </div>
      )}

      {/* High-Fidelity Vector SVG Mascot with Detailed Anatomy & Smooth Animations */}
      <svg
        width={size}
        height={size * 1.18}
        viewBox="0 0 140 165"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`relative transition-transform duration-300 ${
          emotion === 'happy'
            ? 'animate-joyful-bounce'
            : emotion === 'thinking'
            ? 'animate-tilt-frown'
            : emotion === 'sad'
            ? 'animate-sad-look'
            : activeWaving
            ? 'animate-mascotBob'
            : 'animate-idle-bob'
        }`}
      >
        <defs>
          {/* Main Feather Body Gradient */}
          <linearGradient id="owlMainGrad" x1="70" y1="30" x2="70" y2="150" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366f1" />
            <stop offset="0.5" stopColor="#4f46e5" />
            <stop offset="0.85" stopColor="#3730a3" />
            <stop offset="1" stopColor="#312e81" />
          </linearGradient>

          {/* Cute Fluffy Tummy Gradient */}
          <linearGradient id="tummyGrad" x1="70" y1="75" x2="70" y2="140" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fffbeb" />
            <stop offset="0.45" stopColor="#fef3c7" />
            <stop offset="0.85" stopColor="#fde68a" />
            <stop offset="1" stopColor="#fcd34d" />
          </linearGradient>

          {/* Academic Cap Gradient */}
          <linearGradient id="capGrad" x1="15" y1="12" x2="125" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1e1b4b" />
            <stop offset="0.5" stopColor="#312e81" />
            <stop offset="1" stopColor="#1e1b4b" />
          </linearGradient>

          {/* Golden Glasses & Accents Gradient */}
          <linearGradient id="goldGlasses" x1="40" y1="55" x2="100" y2="75" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fef08a" />
            <stop offset="0.4" stopColor="#facc15" />
            <stop offset="0.8" stopColor="#eab308" />
            <stop offset="1" stopColor="#ca8a04" />
          </linearGradient>

          {/* Scholar Bowtie Gradient */}
          <linearGradient id="bowtieGrad" x1="58" y1="92" x2="82" y2="104" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fb7185" />
            <stop offset="0.5" stopColor="#f43f5e" />
            <stop offset="1" stopColor="#e11d48" />
          </linearGradient>

          {/* Eye Pupil Gradient */}
          <radialGradient id="eyePupil" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="70%" stopColor="#020617" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </radialGradient>

          {/* Wing Gradient */}
          <linearGradient id="owlWingGrad" x1="15" y1="25" x2="35" y2="80" gradientUnits="userSpaceOnUse">
            <stop stopColor="#a5b4fc" />
            <stop offset="0.4" stopColor="#818cf8" />
            <stop offset="0.8" stopColor="#4f46e5" />
            <stop offset="1" stopColor="#3730a3" />
          </linearGradient>

          {/* Rosy Blush Gradient */}
          <radialGradient id="blushGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* --- SHADOW AT BASE WITH PULSE --- */}
        <ellipse cx="70" cy="154" rx="42" ry="7" fill="#020617" opacity="0.5" className="animate-pulse" />

        {/* --- LITTLE ORANGE FEET (DETAILED TALONS) --- */}
        <g id="owl-feet">
          {/* Left foot */}
          <ellipse cx="54" cy="149" rx="6" ry="4" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <ellipse cx="48" cy="150" rx="5" ry="3.5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <ellipse cx="60" cy="150" rx="5" ry="3.5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <line x1="48" y1="147" x2="48" y2="152" stroke="#d97706" strokeWidth="1" />
          <line x1="54" y1="146" x2="54" y2="152" stroke="#d97706" strokeWidth="1" />
          <line x1="60" y1="147" x2="60" y2="152" stroke="#d97706" strokeWidth="1" />

          {/* Right foot */}
          <ellipse cx="86" cy="149" rx="6" ry="4" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <ellipse cx="80" cy="150" rx="5" ry="3.5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <ellipse cx="92" cy="150" rx="5" ry="3.5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <line x1="80" y1="147" x2="80" y2="152" stroke="#d97706" strokeWidth="1" />
          <line x1="86" y1="146" x2="86" y2="152" stroke="#d97706" strokeWidth="1" />
          <line x1="92" y1="147" x2="92" y2="152" stroke="#d97706" strokeWidth="1" />
        </g>

        {/* --- BREATHING & FLOATING OWL BODY & FLUFFY TUMMY --- */}
        <g className="animate-owl-breathing animate-owl-float-breath">
          {/* Main Body */}
          <path
            d="M70 36 C38 36, 26 65, 26 100 C26 130, 44 150, 70 150 C96 150, 114 130, 114 100 C114 65, 102 36, 70 36 Z"
            fill="url(#owlMainGrad)"
            stroke="#4338ca"
            strokeWidth="2.5"
          />

          {/* Body Highlight Ridge */}
          <path
            d="M36 60 C32 80, 32 110, 42 130"
            stroke="#818cf8"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.45"
            fill="none"
          />

          {/* Fluffy Tummy */}
          <path
            d="M70 78 C50 78, 40 92, 40 116 C40 136, 52 146, 70 146 C88 146, 100 136, 100 116 C100 92, 90 78, 70 78 Z"
            fill="url(#tummyGrad)"
            stroke="#f59e0b"
            strokeWidth="1.5"
          />

          {/* Tummy Scallop Feathers (Cute layered chevrons) */}
          <g stroke="#d97706" strokeWidth="1.8" strokeLinecap="round" opacity="0.75">
            <path d="M60 92 Q65 96, 70 92 Q75 96, 80 92" fill="none" />
            <path d="M54 104 Q59 108, 64 104 Q69 108, 74 104 Q79 108, 86 104" fill="none" />
            <path d="M58 116 Q64 120, 70 116 Q76 120, 82 116" fill="none" />
            <path d="M64 128 Q70 132, 76 128" fill="none" />
          </g>
        </g>

        {/* --- TUFTED FEATHER EARS (WITH SMOOTH WIGGLE) --- */}
        {/* Left ear */}
        <g className="animate-owl-ear-left">
          <path
            d="M38 46 C32 30, 24 20, 20 22 C22 34, 30 46, 38 52 Z"
            fill="#4f46e5"
            stroke="#3730a3"
            strokeWidth="1.5"
          />
          <path d="M24 25 C26 32, 32 40, 36 44" stroke="#a5b4fc" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="21" cy="23" r="1.5" fill="#e0e7ff" />
        </g>

        {/* Right ear */}
        <g className="animate-owl-ear-right">
          <path
            d="M102 46 C108 30, 116 20, 120 22 C118 34, 110 46, 102 52 Z"
            fill="#4f46e5"
            stroke="#3730a3"
            strokeWidth="1.5"
          />
          <path d="M116 25 C114 32, 108 40, 104 44" stroke="#a5b4fc" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="119" cy="23" r="1.5" fill="#e0e7ff" />
        </g>

        {/* --- CUTE ROSY BLUSH CHEEKS --- */}
        <ellipse cx="40" cy="88" rx="8.5" ry="5.5" fill="url(#blushGrad)" className="animate-owl-blush" />
        <ellipse cx="100" cy="88" rx="8.5" ry="5.5" fill="url(#blushGrad)" className="animate-owl-blush" />

        {/* --- LEFT & RIGHT WINGS (GESTURES PER EMOTION & WAVING) --- */}
        {/* Left Wing */}
        {activeWaving ? (
          // Active welcoming wing wave with smooth realistic multi-keyframe greeting!
          <g className="animate-owl-welcome-wave">
            {/* Primary wing body */}
            <path
              d="M28 78 C10 56, 2 34, 14 26 C24 20, 36 44, 34 76 Z"
              fill="url(#owlWingGrad)"
              stroke="#6366f1"
              strokeWidth="2"
            />
            {/* Layered wing feathers */}
            <path d="M14 26 C18 36, 24 50, 30 62" stroke="#e0e7ff" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M8 38 C14 48, 22 62, 28 72" stroke="#c7d2fe" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="14" cy="26" r="3" fill="#ffffff" />
          </g>
        ) : emotion === 'happy' ? (
          // Joyful raised wing
          <g>
            <path
              d="M28 85 C14 70, 6 52, 14 44 C22 40, 32 60, 34 80 Z"
              fill="url(#owlWingGrad)"
              stroke="#6366f1"
              strokeWidth="2"
            />
            <path d="M14 44 C20 54, 26 66, 30 76" stroke="#c7d2fe" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ) : emotion === 'thinking' ? (
          // Wing resting on hip
          <path
            d="M26 80 C18 85, 14 102, 22 114 C28 110, 32 98, 30 84 Z"
            fill="url(#owlWingGrad)"
            stroke="#6366f1"
            strokeWidth="2"
          />
        ) : emotion === 'sad' ? (
          // Drooping wing
          <path
            d="M26 82 C16 92, 14 116, 24 126 C28 120, 32 104, 30 88 Z"
            fill="#3730a3"
            stroke="#4f46e5"
            strokeWidth="2"
          />
        ) : (
          // Natural cozy resting wing with feathery lines
          <g>
            <path
              d="M28 78 C18 86, 16 108, 26 120 C32 114, 34 98, 32 82 Z"
              fill="url(#owlWingGrad)"
              stroke="#6366f1"
              strokeWidth="2"
            />
            <path d="M22 92 C24 98, 26 106, 28 114" stroke="#c7d2fe" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          </g>
        )}

        {/* Right Wing */}
        {emotion === 'happy' ? (
          // Joyful raised wing
          <g>
            <path
              d="M112 85 C126 70, 134 52, 126 44 C118 40, 108 60, 106 80 Z"
              fill="url(#owlWingGrad)"
              stroke="#6366f1"
              strokeWidth="2"
            />
            <path d="M126 44 C120 54, 114 66, 110 76" stroke="#c7d2fe" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ) : emotion === 'thinking' ? (
          // Wing thoughtfully raised towards beak
          <path
            d="M112 80 C124 75, 128 62, 116 58 C104 56, 92 68, 88 74 C96 82, 106 82, 112 80 Z"
            fill="url(#owlWingGrad)"
            stroke="#6366f1"
            strokeWidth="2"
          />
        ) : emotion === 'sad' ? (
          // Drooping wing
          <path
            d="M114 82 C124 92, 126 116, 116 126 C112 120, 108 104, 110 88 Z"
            fill="#3730a3"
            stroke="#4f46e5"
            strokeWidth="2"
          />
        ) : (
          // Natural cozy resting wing
          <g>
            <path
              d="M112 78 C122 86, 124 108, 114 120 C108 114, 106 98, 108 82 Z"
              fill="url(#owlWingGrad)"
              stroke="#6366f1"
              strokeWidth="2"
            />
            <path d="M118 92 C116 98, 114 106, 112 114" stroke="#c7d2fe" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          </g>
        )}

        {/* --- BIG ANIME/CARTOON EXPRESSIVE EYES --- */}
        <g id="owl-eyes">
          {/* Eye sockets (white base) */}
          <circle cx="50" cy="74" r="17" fill="#ffffff" stroke="#312e81" strokeWidth="2.2" />
          <circle cx="90" cy="74" r="17" fill="#ffffff" stroke="#312e81" strokeWidth="2.2" />

          {/* Pupils & Expressions */}
          {activeWink ? (
            // Playful cute wink (^_~)
            <>
              {/* Left eye open & wide with joyful star sparkles */}
              <circle cx="50" cy="74" r="11.5" fill="url(#eyePupil)" />
              <circle cx="46" cy="70" r="4.5" fill="#ffffff" />
              <circle cx="53" cy="77" r="2.2" fill="#ffffff" />
              <circle cx="44" cy="78" r="2" fill="#fde047" />
              {/* Right eye winking with cute curved arc */}
              <path d="M78 74 Q90 64, 102 74" stroke="#1e1b4b" strokeWidth="4" strokeLinecap="round" fill="none" />
              <circle cx="98" cy="70" r="2" fill="#fde047" />
            </>
          ) : blink ? (
            // Blinking line
            <>
              <path d="M38 74 Q50 79, 62 74" stroke="#1e1b4b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M78 74 Q90 79, 102 74" stroke="#1e1b4b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </>
          ) : emotion === 'happy' || activeWaving ? (
            // Arched happy anime eyes (^_^)
            <>
              <path d="M38 75 Q50 63, 62 75" stroke="#1e1b4b" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <path d="M78 75 Q90 63, 102 75" stroke="#1e1b4b" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <circle cx="44" cy="78" r="2.2" fill="#fde047" />
              <circle cx="96" cy="78" r="2.2" fill="#fde047" />
            </>
          ) : emotion === 'sad' ? (
            // Big glossy puppy eyes
            <>
              <circle cx="51" cy="76" r="11" fill="url(#eyePupil)" />
              <circle cx="89" cy="76" r="11" fill="url(#eyePupil)" />
              <circle cx="48" cy="72" r="4.5" fill="#ffffff" />
              <circle cx="55" cy="78" r="2.5" fill="#ffffff" />
              <circle cx="86" cy="72" r="4.5" fill="#ffffff" />
              <circle cx="93" cy="78" r="2.5" fill="#ffffff" />
              <path d="M96 86 C98 84, 101 84, 101 87 C101 90, 98 92, 97 90 Z" fill="#38bdf8" />
            </>
          ) : emotion === 'thinking' ? (
            // Focused upward gaze
            <>
              <circle cx="53" cy="71" r="11" fill="url(#eyePupil)" />
              <circle cx="93" cy="71" r="11" fill="url(#eyePupil)" />
              <circle cx="50" cy="68" r="4" fill="#ffffff" />
              <circle cx="55" cy="73" r="2" fill="#ffffff" />
              <circle cx="90" cy="68" r="4" fill="#ffffff" />
              <circle cx="95" cy="73" r="2" fill="#ffffff" />
            </>
          ) : (
            // Idle friendly open eyes with subtle natural blink keyframe
            <g className="animate-owl-blink">
              <circle cx="50" cy="74" r="11.5" fill="url(#eyePupil)" />
              <circle cx="90" cy="74" r="11.5" fill="url(#eyePupil)" />
              <circle cx="46" cy="70" r="4.5" fill="#ffffff" />
              <circle cx="53" cy="77" r="2.2" fill="#ffffff" />
              <circle cx="86" cy="70" r="4.5" fill="#ffffff" />
              <circle cx="93" cy="77" r="2.2" fill="#ffffff" />
            </g>
          )}
        </g>

        {/* --- PROFESSOR SPECTACLES (ROUND GOLDEN GLASSES) --- */}
        {showTeacherGlasses && (
          <g id="owl-glasses">
            <circle cx="50" cy="74" r="18" fill="none" stroke="url(#goldGlasses)" strokeWidth="3" />
            <circle cx="90" cy="74" r="18" fill="none" stroke="url(#goldGlasses)" strokeWidth="3" />
            <path d="M68 73 Q70 70, 72 73" stroke="url(#goldGlasses)" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M32 73 L26 72" stroke="url(#goldGlasses)" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M108 73 L114 72" stroke="url(#goldGlasses)" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M42 63 L46 60" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <path d="M82 63 L86 60" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          </g>
        )}

        {/* --- CUTE GOLDEN BEAK (WITH TALKING ANIMATION) --- */}
        <g id="owl-beak" className={isSpeaking && isBeakOpen ? 'translate-y-1 scale-105 origin-center' : ''}>
          <path
            d="M66 76 C66 76, 70 78, 74 76 C74 76, 73 88, 70 92 C67 88, 66 76, 66 76 Z"
            fill="#f59e0b"
            stroke="#d97706"
            strokeWidth="1.3"
          />
          {/* Beak highlight */}
          <ellipse cx="69" cy="80" rx="1.6" ry="3.2" fill="#fde68a" />
          {/* Mouth open gap when speaking */}
          {isSpeaking && isBeakOpen && (
            <ellipse cx="70" cy="87" rx="2.5" ry="1.5" fill="#991b1b" />
          )}
        </g>

        {/* --- ACADEMIC MORTARBOARD (PROFESSOR CAP WITH TASSEL SWAY) --- */}
        {showMortarboard && (
          <g id="owl-mortarboard" transform="translate(0, -6)">
            {/* Cap base skullcap */}
            <path d="M48 38 C48 30, 92 30, 92 38 L90 44 C90 48, 50 48, 50 44 Z" fill="#1e1b4b" stroke="#4338ca" strokeWidth="1.5" />

            {/* Diamond Board */}
            <polygon
              points="70,16 126,29 70,42 14,29"
              fill="url(#capGrad)"
              stroke="#6366f1"
              strokeWidth="2.5"
            />
            {/* Edge shine on board */}
            <line x1="70" y1="17" x2="124" y2="29" stroke="#818cf8" strokeWidth="1.2" opacity="0.6" />

            {/* Golden center button */}
            <circle cx="70" cy="29" r="4.2" fill="#fbbf24" stroke="#d97706" strokeWidth="1.2" />

            {/* Swinging golden tassel */}
            <g className="animate-tasselSway">
              <path
                d="M70 29 Q88 34, 94 48 Q96 56, 92 64"
                stroke="#fbbf24"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Tassel fringe */}
              <rect x="88" y="64" width="8" height="10" rx="2" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
              <line x1="90" y1="74" x2="90" y2="78" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" />
              <line x1="92" y1="74" x2="92" y2="79" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" />
              <line x1="94" y1="74" x2="94" y2="78" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
