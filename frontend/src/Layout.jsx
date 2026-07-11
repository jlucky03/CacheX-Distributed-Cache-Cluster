import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import { AlertTriangle, RotateCcw } from "lucide-react";
import "react-toastify/dist/ReactToastify.css";
import Sidebar from "./components/Sidebar";
import {
  getClusterNodes,
  getClusterStats,
  getClusterEvents,
  getTopKeys,
} from "./services/api";
import { mergeEvents } from "./utils/clusterUtils";
import { calculateHistorySeries } from "./utils/metrics";

export default function Layout() {
  const [nodes, setNodes] = useState({});
  const [stats, setStats] = useState({});
  const [events, setEvents] = useState([]);
  const [localEvents, setLocalEvents] = useState([]);
  const [topKeys, setTopKeys] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  const addLocalEvent = (type, message) => {
    const newEvent = {
      timestamp: Date.now(),
      type,
      message,
    };

    setLocalEvents((prev) => [newEvent, ...prev].slice(0, 60));
    setEvents((prev) => mergeEvents([], [newEvent, ...prev]));
  };

  const fetchData = async () => {
    setLoading(true);

    try {
      const [nodesRes, statsRes, eventsRes, topKeysRes] = await Promise.all([
        getClusterNodes(),
        getClusterStats(),
        getClusterEvents(),
        getTopKeys(),
      ]);

      setNodes(nodesRes.data || {});
      setStats(statsRes.data || {});
      setEvents((prev) => mergeEvents(eventsRes.data || [], prev));
      setTopKeys(topKeysRes.data || []);

      try {
        setHistory((prev) => calculateHistorySeries(prev, statsRes.data));
      } catch (e) {
        // Safe tracking fallback boundary
      }

      if (fetchError) {
        setFetchError(false);
      }
    } catch (error) {
      console.error("Error fetching cluster data:", error);
      if (!fetchError) {
        toast.error("Unable to refresh cluster data");
        setFetchError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 3000);
    return () => clearInterval(id);
  }, []);

  const pageData = {
    nodes,
    stats,
    events,
    localEvents,
    topKeys,
    history,
    loading,
    fetchData,
    addLocalEvent,
  };

  return (
    <>
      <ToastContainer
        position="top-right"
        theme="dark"
        toastClassName="!bg-slate-900 !text-slate-100 !border !border-slate-800"
      />

      <div className="flex min-h-screen bg-slate-950">
        <Sidebar />

        <main className="flex-1 overflow-x-hidden">
          {fetchError && (
            <div className="border-b border-red-500/30 bg-red-950/40 px-6 py-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-400" />
                  <div>
                    <p className="text-sm font-semibold text-red-200">
                      Connection Error
                    </p>
                    <p className="text-xs text-red-300/80">
                      Unable to refresh cluster data. Make sure backend and
                      coordinator are running.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
                  onClick={() => {
                    setFetchError(false);
                    fetchData();
                  }}
                  title="Retry connection"
                >
                  <RotateCcw size={14} />
                  Retry
                </button>
              </div>
            </div>
          )}

          <Outlet context={pageData} />
        </main>
      </div>
    </>
  );
}
