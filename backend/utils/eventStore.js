let events = []; // your in-memory array

function addEvent(type, message) {
  events.unshift({
    // SDE Best Practice: Store raw epoch milliseconds, independent of container timezone
    timestamp: Date.now(), 
    type,
    message
  });
  
  if (events.length > 1000) {
    events.pop();
  }
}

function getEvents() {
  return events;
}

module.exports = { addEvent, getEvents };