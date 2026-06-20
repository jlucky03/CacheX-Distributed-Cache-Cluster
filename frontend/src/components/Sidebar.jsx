import {
  LayoutDashboard,
  Server,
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
        <a href="#overview">
          <LayoutDashboard size={18} /> Overview
        </a>

        <a href="#nodes">
          <Server size={18} /> Nodes
        </a>

        <a href="#operations">
          <Terminal size={18} /> Operations
        </a>

        <a href="#metrics">
          <Activity size={18} /> Metrics
        </a>

        <a href="#events">
          <ScrollText size={18} /> Events
        </a>
      </nav>
    </aside>
  );
}