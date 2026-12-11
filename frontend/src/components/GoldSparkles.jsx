export default function GoldSparkles() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      <span className="star-twinkle absolute top-[6%] left-[8%] text-amber-400 text-xl drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]">✦</span>
      <span className="star-twinkle absolute top-[14%] right-[12%] text-yellow-400 text-2xl drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]" style={{ animationDelay: '0.6s' }}>✧</span>
      <span className="star-twinkle absolute top-[28%] left-[4%] text-amber-500 text-lg drop-shadow-[0_0_8px_rgba(245,158,11,0.85)]" style={{ animationDelay: '1.1s' }}>✦</span>
      <span className="star-twinkle absolute top-[45%] right-[5%] text-yellow-400 text-2xl drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]" style={{ animationDelay: '0.4s' }}>✦</span>
      <span className="star-twinkle absolute bottom-[22%] left-[10%] text-amber-400 text-2xl drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]" style={{ animationDelay: '1.5s' }}>✧</span>
      <span className="star-twinkle absolute bottom-[10%] right-[14%] text-amber-500 text-xl drop-shadow-[0_0_8px_rgba(245,158,11,0.85)]" style={{ animationDelay: '0.9s' }}>✦</span>
      <span className="star-twinkle absolute top-[65%] left-[50%] text-yellow-400 text-lg drop-shadow-[0_0_8px_rgba(250,204,21,0.9)]" style={{ animationDelay: '1.9s' }}>✧</span>
      <span className="glitter-dot absolute top-[10%] left-[32%] w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_#fbbf24]"></span>
      <span className="glitter-dot absolute top-[22%] right-[28%] w-2 h-2 rounded-full bg-yellow-300 shadow-[0_0_12px_#facc15]" style={{ animationDelay: '0.8s' }}></span>
      <span className="glitter-dot absolute top-[52%] left-[18%] w-3 h-3 rounded-full bg-amber-400/90 shadow-[0_0_14px_#f59e0b]" style={{ animationDelay: '1.4s' }}></span>
      <span className="glitter-dot absolute bottom-[30%] right-[22%] w-2.5 h-2.5 rounded-full bg-yellow-300 shadow-[0_0_12px_#fbbf24]" style={{ animationDelay: '0.5s' }}></span>
      <span className="glitter-dot absolute bottom-[12%] left-[38%] w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_12px_#f59e0b]" style={{ animationDelay: '1.7s' }}></span>
      <span className="glitter-dot absolute top-[38%] right-[42%] w-2.5 h-2.5 rounded-full bg-yellow-200 shadow-[0_0_14px_#fde047]" style={{ animationDelay: '1.1s' }}></span>
    </div>
  );
}
