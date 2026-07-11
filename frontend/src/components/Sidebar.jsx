import { NavLink } from "react-router-dom";
import clsx from "clsx";
import {
  LayoutDashboard,
  Activity,
  Terminal,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

const navLinkClass = ({ isActive }) =>
  clsx(
    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
    isActive
      ? "bg-slate-800 text-slate-100"
      : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
  );

export default function Sidebar() {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950">
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900">
          <ShieldCheck size={22} className="text-emerald-400" />
        </div>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-100">
            CacheX
          </h2>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Cluster Monitor
          </p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} />
          Overview
        </NavLink>
        <NavLink to="/operations" className={navLinkClass}>
          <Terminal size={18} />
          Operations
        </NavLink>
        <NavLink to="/metrics" className={navLinkClass}>
          <Activity size={18} />
          Metrics
        </NavLink>
        <NavLink to="/events" className={navLinkClass}>
          <ScrollText size={18} />
          Events
        </NavLink>
      </nav>

      <div className="border-t border-slate-800 p-4 font-mono text-[10px] text-slate-600">
        v1.0 · distributed-cache-cluster
      </div>
    </aside>
  );
}
