import React from 'react';

export default function LiquidBlobs({ subtle = false }) {
  const opacity = subtle ? 'opacity-25' : 'opacity-45';
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div
        className={`liquid-blob -top-24 -left-24 w-96 h-96 bg-gradient-to-br from-[#FF7A1A]/45 via-[#FF9D42]/28 to-transparent ${opacity}`}
      />
      <div
        className={`liquid-blob top-1/3 -right-28 w-[26rem] h-[26rem] bg-gradient-to-bl from-[#00CFEA]/40 via-[#00AFC8]/25 to-transparent ${opacity}`}
        style={{ animationDelay: '-5s', animationDuration: '18s' }}
      />
      <div
        className={`liquid-blob -bottom-32 left-1/4 w-[28rem] h-[22rem] bg-gradient-to-tr from-[#F05A00]/28 via-[#FF7A1A]/20 to-[#00CFEA]/24 ${opacity}`}
        style={{ animationDelay: '-9s', animationDuration: '20s' }}
      />
    </div>
  );
}
