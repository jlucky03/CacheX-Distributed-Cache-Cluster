import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Activity,
  Terminal,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <ShieldCheck size={28} />

        <div>
          <h2>CacheX</h2>
          <p>Cluster Monitor</p>
        </div>
      </div>

      <nav>
        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "active" : "") }>
          <LayoutDashboard size={18} /> Overview
        </NavLink>

        <NavLink to="/operations" className={({ isActive }) => (isActive ? "active" : "") }>
          <Terminal size={18} /> Operations
        </NavLink>

        <NavLink to="/metrics" className={({ isActive }) => (isActive ? "active" : "") }>
          <Activity size={18} /> Metrics
        </NavLink>

        <NavLink to="/events" className={({ isActive }) => (isActive ? "active" : "") }>
          <ScrollText size={18} /> Events
        </NavLink>
      </nav>
    </aside>
  );
}