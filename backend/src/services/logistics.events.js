/**
 * Real-time SSE event bus for Logistics & Shipment updates.
 * Pushes booking, shipment status, GPS location, message, and notification events
 * to connected farmers and transport providers.
 */
const userStreams = new Map();

function addSubscriber(userId, res) {
  if (!userStreams.has(userId)) {
    userStreams.set(userId, new Set());
  }
  const set = userStreams.get(userId);
  set.add(res);

  return () => {
    set.delete(res);
    if (set.size === 0) {
      userStreams.delete(userId);
    }
  };
}

function publishToUser(userId, eventName, payload) {
  if (!userId) return;
  const set = userStreams.get(String(userId));
  if (!set || set.size === 0) return;

  const dataStr = JSON.stringify({
    event: eventName,
    payload,
    timestamp: new Date().toISOString(),
  });

  for (const res of set) {
    try {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${dataStr}\n\n`);
      if (typeof res.flush === 'function') res.flush();
    } catch {
      set.delete(res);
    }
  }
}

function publishToUsers(userIds, eventName, payload) {
  const unique = new Set((userIds || []).filter(Boolean).map(String));
  for (const uid of unique) {
    publishToUser(uid, eventName, payload);
  }
}

module.exports = {
  addSubscriber,
  publishToUser,
  publishToUsers,
};
