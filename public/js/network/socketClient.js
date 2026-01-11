let socket;

export function connectSocket(onMessage) {
  const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  socket = new WebSocket(`${wsProtocol}//${location.host}`);

  socket.onopen = () => {
    console.log('[WebSocket] Connected to server');
  };

  socket.onmessage = e => {
    console.log('[WebSocket] Received:', e.data);
    const msg = JSON.parse(e.data);
    onMessage(msg);
    document.dispatchEvent(new CustomEvent('server-message', { detail: msg }));
  };

  socket.onerror = (error) => {
    console.error('[WebSocket] Error:', error);
  };

  socket.onclose = () => {
    console.log('[WebSocket] Connection closed');
  };

  return socket;
}

export function send(type, payload = {}) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.warn('[WebSocket] Cannot send - socket not ready. State:', socket?.readyState);
    return;
  }
  const message = { type, payload };
  console.log('[WebSocket] Sending:', message);
  socket.send(JSON.stringify(message));
}
