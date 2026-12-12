import { Compass } from 'lucide-react';

export function VistaraLogo({
  compact = false,
  dark = false,
}: {
  compact?: boolean;
  dark?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 via-teal-600 to-amber-500 text-white shadow-sm">
        <Compass className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div
            className={`font-display text-base font-extrabold tracking-tight ${
              dark ? 'text-white' : 'text-slate-900'
            }`}
          >
            VISTARA <span className="text-amber-500">HOLIDAYS</span>
          </div>
          <div
            className={`text-[11px] font-medium tracking-wide ${
              dark ? 'text-cyan-200/80' : 'text-slate-500'
            }`}
          >
            vistaraholiday.in · Goa &amp; Himalayas
          </div>
        </div>
      )}
    </div>
  );
}
