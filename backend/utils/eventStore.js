let events = [];

function addEvent(type, message) {
  const currentTimestamp = new Date();
  
  // 🌟 GUARDRAIL: Check if the exact same message was logged within the last 1000ms
  const isDuplicate = events.some(event => {
    const eventTime = new Date(event.timestamp);
    const timeDifference = currentTimestamp - eventTime;
    
    return event.type === type && 
           event.message === message && 
           timeDifference < 1000; // 1 second threshold window
  });

  // If it's a duplicate, drop it out of the data stream entirely
  if (isDuplicate) {
    return;
  }

  // Otherwise, push it cleanly to the top of the timeline array
  events.unshift({
    type,
    message,
    timestamp: currentTimestamp.toISOString()
  });

  // Optional: Prevent memory exhaustion by slicing the history limit to 100 items
  if (events.length > 100) {
    events = events.slice(0, 100);
  }
}

function getEvents() {
  return events;
}

function clearEvents() {
  events = [];
}

module.exports = {
  addEvent,
  getEvents,
  clearEvents
};