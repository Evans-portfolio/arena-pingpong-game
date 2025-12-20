let socket;

export function connectSocket(onMessage) {
  socket = new WebSocket(`ws://${location.host}`);

  socket.onmessage = e => {
    const msg = JSON.parse(e.data);
    onMessage(msg);
    document.dispatchEvent(new CustomEvent('server-message', { detail: msg }));
  };

  return socket;
}

export function send(type, payload = {}) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ type, ...payload }));
}
