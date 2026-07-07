import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { getEventImpact } from "../utils/clusterUtils";

export default function EventsPage() {
  const { events = [], topKeys = [] } = useOutletContext();
  const [selectedEvent, setSelectedEvent] = useState(null);

  return (
    <div>
      <section id="events">
        <h1>Live Cluster Events</h1>
        <p>Real-time timeline of cluster operations, failover activity, and hot keys.</p>

        <div className="events-page-grid">
          <div className="events-panel">
            {events.length === 0 ? (
              <p className="empty-events">
                No cluster events yet. Perform cache or node operations to generate events.
              </p>
            ) : (
              events.map((event, index) => (
                <div
                  className="event-card"
                  key={index}
                  onClick={() => setSelectedEvent(event)}
                  style={{ cursor: "pointer" }}
                >
                  {/* SDE-1 Best Practice: Parse the epoch integer directly to localized client time string */}
                  <div className="event-time">
                    {new Date(event.timestamp || Date.now()).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </div>

                  <div className={`event-badge badge-${event.type}`}>
                    {event.type}
                  </div>

                  <div className="event-message">{event.message}</div>
                </div>
              ))
            )}
          </div>

          <section className="hotkeys-card events-hotkeys">
            <h2>🔥 Top Hot Keys</h2>

            {topKeys.length === 0 ? (
              <p className="empty-events">No hot keys yet. Run some GET requests.</p>
            ) : (
              topKeys.slice(0, 10).map((item, index) => (
                <div className="hotkey-row" key={index}>
                  <span>
                    #{index + 1} {item.key}
                  </span>
                  <b>{item.hits} hits</b>
                </div>
              ))
            )}
          </section>
        </div>

        {selectedEvent && (
          <div className="route-card">
            <h3>Event Details</h3>

            <div className="metric-list">
              <p><span>Type</span><b>{selectedEvent.type}</b></p>
              <p><span>Time</span>
                <b>
                  {new Date(selectedEvent.timestamp || Date.now()).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </b>
              </p>
              <p><span>Message</span><b>{selectedEvent.message}</b></p>
              <p><span>Impact</span><b>{getEventImpact(selectedEvent)}</b></p>
            </div>

            <button
              className="secondary-btn"
              onClick={() => setSelectedEvent(null)}
            >
              Close
            </button>
          </div>
        )}
      </section>
    </div>
  );
}