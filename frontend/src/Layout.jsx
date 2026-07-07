import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import { AlertTriangle, RotateCcw } from "lucide-react";
import "react-toastify/dist/ReactToastify.css";
import Sidebar from "./components/Sidebar";
import { SummaryCardsLoader } from "./components/LoadingSkeletons";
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
      timestamp: Date.now(), // Use numerical epoch timestamps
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

      // Clean SDE-1 Refactor: Offload math calculations safely to your utility function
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

  // SDE-1 Fix: Make sure 'history' is included in your shared page data parameters context link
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
      <ToastContainer position="top-right" />

      <div className="dashboard-layout">
        <Sidebar />

        <main className="app">
          {fetchError && (
            <div className="offline-banner">
              <div className="banner-content">
                <AlertTriangle size={18} className="banner-icon" />
                <div className="banner-text">
                  <p className="banner-title">Connection Error</p>
                  <p className="banner-message">
                    Unable to refresh cluster data. Make sure backend and coordinator are running.
                  </p>
                </div>
                <button 
                  className="banner-retry-btn" 
                  onClick={() => {
                    setFetchError(false);
                    fetchData();
                  }}
                  title="Retry connection"
                >
                  <RotateCcw size={16} />
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* SDE-1 Best Practice: The loaders are handled cleanly down inside individual sub-pages via context hooks now */}
          <Outlet context={pageData} />
        </main>
      </div>
    </>
  );
}