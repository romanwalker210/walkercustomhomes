export default function ProgressBar({ percent = 0, showLabel = true, size = 'md' }) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const heights = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' };

  const color =
    clamped === 100
      ? 'bg-green-500'
      : clamped >= 50
      ? 'bg-blue-500'
      : 'bg-blue-400';

  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 bg-gray-200 rounded-full overflow-hidden ${heights[size]}`}>
        <div
          className={`${heights[size]} ${color} rounded-full transition-all duration-500`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-sm font-medium text-gray-700 min-w-[3rem] text-right">
          {clamped}%
        </span>
      )}
    </div>
  );
}
