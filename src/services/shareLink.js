export async function shareLink(url) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ url });
      return false;
    } catch (error) {
      if (error.name === 'AbortError') return false;
    }
  }
  await navigator.clipboard.writeText(url);
  return true;
}
