import React from 'react';
import type { KitIconKey } from '../game/types';

export const KitIcon: React.FC<{
  iconKey: KitIconKey;
  color?: string;
  size?: number;
}> = ({ iconKey, color = '#f8fafc', size = 20 }) => {
  switch (iconKey) {
    case 'sword':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M19 3L11 11L13 13L21 5V3H19Z"
            fill={color}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <path
            d="M8.5 11.5L12.5 15.5M10.5 13.5L6 18L4 20L6 18L10.5 13.5Z"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'bricks':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="5" width="8" height="6" rx="1" fill={color} stroke="#0f172a" strokeWidth="1.4" />
          <rect x="13" y="5" width="8" height="6" rx="1" fill={color} stroke="#0f172a" strokeWidth="1.4" />
          <rect x="3" y="13" width="12" height="6" rx="1" fill={color} stroke="#0f172a" strokeWidth="1.4" />
          <rect x="17" y="13" width="4" height="6" rx="1" fill={color} stroke="#0f172a" strokeWidth="1.4" />
        </svg>
      );
    case 'bow':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 19C5 11.5 11.5 5 19 5"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line x1="5.5" y1="18.5" x2="18.5" y2="5.5" stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M8 16L19 5M19 5H14.5M19 5V9.5" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2C12 2 18 7.5 18 13.5C18 17.5 15.3 21 12 21C8.7 21 6 17.5 6 13.5C6 10.5 7.5 8 9 6.5C9 9 10.5 10 10.5 10C10.5 10 10 6.5 12 2Z"
            fill={color}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'ghost':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3C7.6 3 4 6.6 4 11V20L7 18L9.5 20L12 18L14.5 20L17 18L20 20V11C20 6.6 16.4 3 12 3Z"
            fill={color}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <circle cx="9.5" cy="10.5" r="1.4" fill="#0f172a" />
          <circle cx="14.5" cy="10.5" r="1.4" fill="#0f172a" />
        </svg>
      );
    case 'wrench':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M14.7 6.3a4.5 4.5 0 0 0-5.4 6.3l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4.5 4.5 0 0 0 6.3-5.4l-2.6 2.6-2.1-2.1 2.6-2.6z"
            fill={color}
            stroke="#0f172a"
            strokeWidth="1.4"
          />
        </svg>
      );
    case 'crown':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3 18L5 7L10 12L12 5L14 12L19 7L21 18H3Z"
            fill={color}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        </svg>
      );
  }
};
