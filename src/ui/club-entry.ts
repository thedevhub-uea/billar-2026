import type { ClubAccount } from '../adapters/club';
import { byId, button, t } from './preferences';

/** The player approves the entry on a page of the club, in another tab. This one waits. */
export async function clubEntry(
  club: ClubAccount,
  panel: (html: string, message: string) => void,
  signal: AbortSignal,
) {
  const cancel = button('cancelEntry', t('Cancelar', 'Cancel'));
  panel(cancel, t('Conectando…', 'Connecting…'));
  await club.signIn((address, code) => {
    panel(
      '<p><a id="clubEntry" target="_blank" rel="noopener"></a></p><p>' +
        t('Comprueba que allí aparece este código:', 'Check that this code appears there:') +
        ' <strong id="clubCode"></strong></p>' +
        cancel,
      t('Esperando tu permiso…', 'Waiting for your approval…'),
    );
    const link = byId<HTMLAnchorElement>('clubEntry');
    link.href = address;
    link.textContent = t('Abrir la página del club para entrar', 'Open the club page to enter');
    link.focus();
    byId('clubCode').textContent = code;
  }, signal);
}
