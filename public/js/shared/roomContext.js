/**
 * Room context shared across screens.
 * Keeps roomId (code) and roomName so UI can display invite info.
 */

let roomId = null;
let roomName = null;
let isSoloMode = false;

export function setRoomContext(next) {
  if (!next) return;
  if (next.roomId) roomId = String(next.roomId).toUpperCase();
  if (next.roomName !== undefined) roomName = next.roomName;
  if (typeof next.isSoloMode === 'boolean') isSoloMode = next.isSoloMode;
}

export function clearRoomContext() {
  roomId = null;
  roomName = null;
  isSoloMode = false;
}

export function getRoomId() {
  return roomId;
}

export function getRoomName() {
  return roomName;
}

export function getIsSoloMode() {
  return isSoloMode;
}

export function getInviteLink() {
  if (!roomId) return null;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomId);
    url.hash = '';
    return url.toString();
  } catch {
    return `${window.location.origin}/?room=${encodeURIComponent(roomId)}`;
  }
}

export async function copyToClipboard(text) {
  if (!text) return false;

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers or insecure contexts
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}
