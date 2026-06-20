const events = [];

function addEvent(type, message) {
  events.unshift({
    time: new Date().toLocaleTimeString(),
    type,
    message,
  });

  if (events.length > 50) events.pop();
}

function getEvents() {
  return events;
}

module.exports = {
  addEvent,
  getEvents,
};