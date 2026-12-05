let activeCount = 0;
const listeners = new Set();

function notify() {
  for (const listener of listeners) {
    listener(activeCount);
  }
}

export function startApiCall() {
  activeCount += 1;
  notify();
}

export function endApiCall() {
  activeCount = Math.max(0, activeCount - 1);
  notify();
}

export function subscribeApiActivity(listener) {
  listeners.add(listener);
  listener(activeCount);
  return () => listeners.delete(listener);
}
