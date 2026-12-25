import React from 'react';

export type PieceCode =
  | 'wP' | 'wN' | 'wB' | 'wR' | 'wQ' | 'wK'
  | 'bP' | 'bN' | 'bB' | 'bR' | 'bQ' | 'bK';

interface ChessPieceProps {
  piece: PieceCode;
  className?: string;
}

/**
 * Crisp inline SVG Staunton / Neo-inspired chess pieces.
 * Zero external image URLs — always sharp at any DPI and works offline.
 */
export const ChessPieceSvg: React.FC<ChessPieceProps> = ({ piece, className = 'w-full h-full' }) => {
  const isWhite = piece[0] === 'w';
  const fill = isWhite ? '#FAF8F2' : '#2E3136';
  const shade = isWhite ? '#DFD8C8' : '#1B1D21';
  const stroke = isWhite ? '#2B2926' : '#0E0F12';
  const detail = isWhite ? '#2B2926' : '#D5D8DC';
  const type = piece[1];

  return (
    <svg
      viewBox="0 0 45 45"
      className={`${className} select-none pointer-events-none drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.28)]`}
      aria-hidden="true"
    >
      {type === 'P' && (
        <g>
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M26 11.2c.9.9 1.2 2.4.6 3.7 1.7 1.1 2.7 3 2.7 5.2 0 2-.9 3.7-2.4 4.8 2.7 1.2 6.5 5.4 6.5 12.6H22c5.4-1 7.3-5.6 5.2-11.2 1.1-1.5 1.1-3.6.3-5.4-.5-1.1-.7-2.1-.6-3.2.5-.8.7-1.7.7-2.7 0-1.6-.6-3-1.6-3.8z"
            fill={shade}
            opacity="0.65"
          />
          <path d="M11 39.5h23" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
        </g>
      )}

      {type === 'R' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M34 14l-3 3H14l-3-3" fill={shade} stroke={stroke} strokeWidth="1.6" />
          <path d="M31 17v12.5H14V17" fill={fill} stroke={stroke} strokeWidth="1.6" />
          <path d="M26 17v12.5h5V17h-5z" fill={shade} opacity="0.65" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" fill={shade} stroke={stroke} strokeWidth="1.6" />
          <path d="M12.5 32h20" stroke={detail} strokeWidth="1.1" opacity="0.45" />
          <path d="M14 17h17" stroke={detail} strokeWidth="1.1" opacity="0.45" />
        </g>
      )}

      {type === 'N' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M24.5 11.2c8.6 1.8 12.6 8.3 12.2 26.8h-7c.3-10.3-2.5-18.8-5.2-26.8z"
            fill={shade}
            opacity="0.6"
          />
          <circle cx="9.2" cy="25.5" r="0.9" fill={detail} />
          <ellipse cx="14.9" cy="15.7" rx="0.9" ry="1.6" transform="rotate(30 14.9 15.7)" fill={detail} />
          <path d="M9.5 39h29" stroke={stroke} strokeWidth="1.7" />
        </g>
      )}

      {type === 'B' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M22.5 11.8c4.4 2.1 6.7 6.3 6.2 10.3-.4 2.8-2 4.1-3.2 4.6 1.8.8 3.2 2.4 3.4 4.4-1.8 1.4-4 1.8-6.4 1.8 3.2-.6 4.9-2.3 4.6-4.5-.3-1.7-1.4-2.7-2.6-3.2 2.2-1.8 2.8-6.6 1.1-10.6-.8-1.3-1.9-2.2-3.1-2.8z"
            fill={shade}
            opacity="0.6"
          />
          <circle cx="22.5" cy="8" r="2.5" fill={fill} stroke={stroke} strokeWidth="1.6" />
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke={detail} strokeWidth="1.45" />
        </g>
      )}

      {type === 'Q' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0M11 36.5c7-1.2 16-1.2 23 0" fill="none" stroke={detail} strokeWidth="1.3" opacity="0.8" />
          <circle cx="6" cy="12" r="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="14" cy="9" r="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="22.5" cy="8" r="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="31" cy="9" r="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="39" cy="12" r="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
        </g>
      )}

      {type === 'K' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={stroke} strokeWidth="1.9" />
          <path
            d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M28 18c3.5-1 7 1 7 4.8 0 3.2-3 5.5-5.5 6.8V36c-2.5 1.4-4.5 1.8-6.5 1.8 4-2.5 4.6-6.2 4.6-9 2.7-1.6 4.7-3.4 4.7-5.8 0-2.5-1.8-4.3-4.3-5z"
            fill={shade}
            opacity="0.6"
          />
          <path
            d="M12.5 30c5.5-3 14.5-3 20 0M12.5 33.5c5.5-3 14.5-3 20 0M12.5 37c5.5-3 14.5-3 20 0"
            fill="none"
            stroke={detail}
            strokeWidth="1.35"
            opacity="0.85"
          />
        </g>
      )}
    </svg>
  );
};
