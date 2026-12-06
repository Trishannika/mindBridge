// components/requestControl.js
// The /api/chat request in flight (one at a time). The Stop button and the
// Esc key abort it.

let activeController = null;

/** @returns {AbortController} a controller registered as the active request */
export function beginRequest() {
  const controller = new AbortController();
  activeController = controller;
  return controller;
}

export function endRequest(controller) {
  if (activeController === controller) activeController = null;
}

/** Aborts the active request. Returns true if there was one. */
export function stopActiveRequest() {
  if (!activeController) return false;
  activeController.abort();
  return true;
}
