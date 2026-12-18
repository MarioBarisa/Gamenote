import { ref } from 'vue';

export const notice = ref(null);
let timer;
export function notify(message, gameId = null, warning = false) {
  clearTimeout(timer);
  notice.value = { message, gameId, warning };
  if (!warning) timer = setTimeout(() => { notice.value = null; }, 6500);
}
