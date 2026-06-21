import React from 'react';

interface AdPlaceholderProps {
  type: 'leaderboard' | 'rectangle';
  className?: string;
}

export function AdPlaceholder({ type, className = '' }: AdPlaceholderProps) {
  const isLeaderboard = type === 'leaderboard';
  
  return (
    <div 
      className={`mx-auto flex items-center justify-center border-2 border-dashed border-[#8A2BE2]/20 bg-[#2D1B4E]/10 rounded text-xs font-mono text-[#8A2BE2]/60 select-none ${
        isLeaderboard 
          ? 'w-full max-w-[728px] h-[90px] my-6' 
          : 'w-[300px] h-[250px] my-4'
      } ${className}`}
      aria-label="Google Ad Placeholder"
    >
      <div className="text-center">
        <p className="font-bold">Google Ads</p>
        <p className="text-[10px] text-zinc-500">
          {isLeaderboard ? 'Leaderboard (728x90)' : 'Medium Rectangle (300x250)'}
        </p>
      </div>
    </div>
  );
}
