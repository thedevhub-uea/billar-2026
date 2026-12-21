import { button, t } from './preferences';

/** Ask inside the page. Sandboxed documents ignore window.confirm and always answer no. */
export function ask(message: string, accept: string): Promise<boolean> {
  const dialog = document.createElement('dialog');
  dialog.className = 'deck ask';
  dialog.setAttribute('aria-labelledby', 'question');
  dialog.innerHTML = `<p id="question"></p><div class="versus">${button('accept', accept, true)}${button('decline', t('Cancelar', 'Cancel'))}</div>`;
  dialog.querySelector('#question')!.textContent = message;
  document.getElementById('pocket')!.append(dialog);
  return new Promise((resolve) => {
    dialog.onclick = (e) => {
      const id = (e.target as Element).closest('button')?.id;
      if (id) dialog.close(id);
    };
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === 'accept');
    };
    dialog.showModal();
    dialog.querySelector<HTMLElement>('#decline')!.focus();
  });
}
