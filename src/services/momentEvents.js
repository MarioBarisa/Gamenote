export const moments = new EventTarget();

export function createMomentInbox(ownerId) {
  const pending = [];
  let display;

  function receive(event) {
    if (event.detail.ownerId !== ownerId) return;
    if (display) display(event.detail);
    else pending.push(event.detail);
  }

  moments.addEventListener('saved', receive);
  moments.addEventListener('unlocked', receive);

  return {
    connect(handler) {
      display = handler;
      for (const detail of pending.splice(0)) display(detail);
    },
    close() {
      moments.removeEventListener('saved', receive);
      moments.removeEventListener('unlocked', receive);
      pending.length = 0;
      display = null;
    },
  };
}
