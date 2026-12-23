import { button, t } from './preferences';

/** Ask inside the page. Sandboxed documents ignore window.confirm and always answer no. */
export function choose(message: string, answers: [id: string, label: string][]): Promise<string> {
  const dialog = document.createElement('dialog');
  dialog.className = 'deck ask';
  dialog.setAttribute('aria-labelledby', 'question');
  dialog.innerHTML = `<p id="question"></p><div class="versus">${answers.map(([id, label], i) => button(id, label, i === 0)).join('')}</div>`;
  dialog.querySelector('#question')!.textContent = message;
  document.getElementById('pocket')!.append(dialog);
  return new Promise((resolve) => {
    dialog.onclick = (e) => {
      const id = (e.target as Element).closest('button')?.id;
      if (id) dialog.close(id);
    };
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue);
    };
    dialog.showModal();
    dialog.querySelector<HTMLElement>('button:last-of-type')!.focus();
  });
}
export const ask = async (message: string, accept: string) =>
  (await choose(message, [
    ['accept', accept],
    ['decline', t('Cancelar', 'Cancel')],
  ])) === 'accept';
