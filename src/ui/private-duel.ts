import { z } from 'zod';
import {
  nickname,
  type MatchSession,
  type RemoteAuthority,
  type MatchEvent,
} from '../match-session';
import { humanSnapshotSchema } from '../storage/save-schema';
import { applyDuelDelta } from '../adapters/ignite/duel-delta';
import { ClubAccount, ClubError } from '../adapters/club';
import { isolated } from '../adapters/workers';
import { tabStore } from '../storage/tab-store';
import { ask } from './ask';
import { byId, t, button, value } from './preferences';
import type { mountMatch } from './match-view';

const errors: Record<string, () => string> = {
  invalid: () => t('Formato o versión incompatible.', 'Invalid format or version.'),
  denied: () =>
    t('Acceso denegado. Comprueba la invitación.', 'Access denied. Check the invitation.'),
  rate: () => t('Demasiados intentos. Espera un momento.', 'Too many requests. Wait a moment.'),
  expired: () => t('Sala o sesión caducada.', 'Room or session expired.'),
  full: () => t('Sala completa.', 'Room is full.'),
  capacity: () => t('Servidor lleno. Inténtalo más tarde.', 'Server full. Try again later.'),
  name: () => t('Ese nombre está ocupado.', 'That name is taken.'),
  command: () =>
    t(
      'Acción rechazada. Revisa la posición y el turno.',
      'Action rejected. Check placement and turn.',
    ),
  maintenance: () => t('Servidor en mantenimiento.', 'Server under maintenance.'),
  waiting: () => t('Esperando al rival…', 'Waiting for opponent…'),
  offline: () =>
    t(
      'Servicio no disponible. Puedes jugar contra CPU o en local.',
      'Service unavailable. CPU and local play are available.',
    ),
  idle: () => t('Cerrado por inactividad.', 'Closed for inactivity.'),
  occupied: () => t('Ya tienes una plaza reservada.', 'You already hold a seat.'),
  draining: () =>
    t('Próximo mantenimiento. No se admiten partidas nuevas.', 'Maintenance soon. No new matches.'),
};
const key = 'pocket.online.v2:' + new URL('./', location.href).pathname;
const read = (id: string) => byId<HTMLInputElement>(id).value.trim();
const credential = z.strictObject({
  room: z.string().regex(/^[a-f0-9]{12}$/),
  ticket: z.string().regex(/^[a-f0-9]{64}$/),
});
function stored() {
  try {
    return credential.parse(JSON.parse(tabStore.get(key) ?? 'null'));
  } catch {
    return undefined;
  }
}

// Sandboxed Chromium pages may not use the asynchronous clipboard.
function copySelection(text: string) {
  const area = document.createElement('textarea');
  area.value = text;
  document.body.append(area);
  area.select();
  const done = document.execCommand('copy');
  area.remove();
  return done;
}

export function onlineDuel(
  session: MatchSession,
  view: ReturnType<typeof mountMatch>,
  show: (html: string) => void,
  home: () => void,
  rules: string,
) {
  const { engine } = session;
  const heading = 'Online';
  const back = button('cancelRoom', t('Volver', 'Back'));
  const menu = byId('menu');
  let status = '',
    invite = '',
    active = false,
    closed = false,
    lostAt = 0,
    turnEnds = 0,
    retrying = 0,
    revision = 0,
    seq = 0,
    rtt = 0,
    lastSeen = 0;
  let reconnect: (() => void) | undefined;
  let socket: WebSocket | undefined, timer: number | undefined, heartbeat: number | undefined;
  let credentialState = stored();
  let baseline: ReturnType<typeof humanSnapshotSchema.parse> | undefined;
  let authenticated = false;
  const set = (message: string) => {
    status = message;
    const target = byId(active ? 'linkState' : 'roomNotice');
    if (target) target.textContent = message + (rtt ? ' · ' + rtt + ' ms' : '');
  };
  const send = (data: object) => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ v: 1, ...data }));
  };
  const vote = (type: string, data?: object) => send({ type, data, revision, seq: ++seq });
  const remote: RemoteAuthority = {
    seat: 'player',
    status: '',
    enabled: false,
    preview(shot) {
      vote('preview', { shot });
    },
    send(data) {
      remote.enabled = false;
      remote.status = t('Confirmando…', 'Confirming…');
      set(remote.status);
      vote('action', data);
    },
    settled() {
      vote('settled');
    },
    rematch() {
      vote('again');
    },
    leave() {
      send({ type: 'leave' });
      stop();
    },
  };
  const store = (credentials?: z.infer<typeof credential>) => {
    credentialState = credentials;
    if (!tabStore.set(key, credentials && JSON.stringify(credentials)))
      set(t('Recarga sin recuperación.', 'Reload recovery unavailable.'));
  };
  function stop(keepTicket = false) {
    if (closed) return;
    closed = true;
    if (!keepTicket) store();
    clearInterval(heartbeat);
    clearTimeout(timer);
    entry?.abort();
    socket?.close();
    socket = undefined;
    menu.removeEventListener('click', click);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', wake);
    byId('linkState').textContent = '';
  }
  function fail(message: string, keepTicket = false) {
    stop(keepTicket);
    if (active)
      void view.exit(true).then(() => {
        byId('notice').textContent = message;
      });
    else {
      home();
      byId('notice').textContent = message;
    }
  }
  const root = new URL('./online/', location.href);
  const identityKey = key + '.identity';
  const club = new ClubAccount(new URL('./', location.href), key + '.club');
  let entry: AbortController | undefined,
    attempt = 0;
  const register = byId('pocket');
  let label = '',
    account = false,
    filter = 'all',
    page = 0,
    section = '',
    category = '',
    joined = false;
  function showPanel(title: string, html: string, message = '') {
    show('<h2>' + title + '</h2><p id="roomNotice" role="status"></p>' + html);
    set(message);
  }
  const goBack = button('onlineBack', t('Volver', 'Back'));
  function keep(id?: string) {
    if (!tabStore.set(identityKey, id))
      set(t('Sin recuperación al recargar.', 'Reload recovery unavailable.'));
  }
  let identity = tabStore.get(identityKey);
  const endpoint = new URL('sync', root);
  endpoint.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  async function serviceStatus() {
    const signal = AbortSignal.timeout(4500);
    try {
      const response = await fetch(new URL('status', root), {
        cache: 'no-store',
        redirect: 'error',
        signal,
      });
      if (!response.ok) throw Error();
      return await response.json();
    } catch (error) {
      if (!isolated) throw error;
      // WebKit refuses every fetch from a sandboxed page, but still allows a socket to its own host.
      return new Promise((resolve, reject) => {
        const ws = new WebSocket(endpoint);
        signal.addEventListener('abort', () => ws.close());
        ws.onopen = () => ws.send('{"v":1,"type":"status"}');
        ws.onmessage = (e) => {
          try {
            resolve(JSON.parse(e.data));
          } catch (reason) {
            reject(reason);
          }
          ws.close();
        };
        ws.onclose = () => reject(error);
      });
    }
  }
  // Background tabs delay timers. Retry at once when the player or the network returns.
  function wake() {
    if (document.visibilityState === 'hidden' || !reconnect) return;
    clearTimeout(timer);
    reconnect();
  }
  function form() {
    showPanel(heading, back, t('Comprobando servicio…', 'Checking service…'));
    void Promise.all([serviceStatus(), club.available()])
      .then(([info, accounts]) => {
        if (closed) return;
        if (info.version !== 2 || info.sdk !== '0.1.0-alpha.4')
          return set(
            t(
              'Actualiza el juego. Versión incompatible.',
              'Refresh the game. Incompatible version.',
            ),
          );
        if (info.maintenance || (!info.ready && !credentialState))
          return set(errors.maintenance!());
        if (identity) return connect({ kind: 'resume', session: identity });
        if (credentialState) store();
        showPanel(
          heading,
          (info.account && accounts
            ? button('account', t('Usar cuenta del club', 'Use club account'), true)
            : '') +
            (info.guests
              ? '<label>' +
                t('Nombre de invitado', 'Guest name') +
                '<input autocomplete="off" maxlength="10" id="nickname" aria-describedby="guestNote"></label>' +
                '<small id="guestNote">' +
                t(
                  'El historial de ambos guarda tu alias y el resultado 90 días. Evita usar datos personales.',
                  'Both match histories show your alias and result for 90 days. Avoid personal details.',
                ) +
                '</small>' +
                button(
                  'guest',
                  t('Entrar como invitado', 'Play as guest'),
                  !(info.account && accounts),
                )
              : '') +
            back,
          t('Servicio disponible', 'Service available'),
        );
        byId('nickname')?.focus();
      })
      .catch(() => {
        if (!closed)
          showPanel(
            heading,
            button('retryService', t('Reintentar', 'Retry')) + back,
            errors.offline!(),
          );
      });
  }
  /** The player approves the entry on a page of the club, in another tab. This one waits. */
  async function signIn() {
    const control = (entry = new AbortController());
    const cancel = button('cancelEntry', t('Cancelar', 'Cancel'));
    showPanel(heading, cancel, t('Conectando…', 'Connecting…'));
    try {
      await club.signIn((address, code) => {
        showPanel(
          heading,
          '<p><a id="clubEntry" target="_blank" rel="noopener"></a></p><p>' +
            t('Comprueba que allí aparece este código:', 'Check that this code appears there:') +
            ' <strong id="clubCode" style="white-space:nowrap"></strong></p>' +
            cancel,
          t('Esperando tu permiso…', 'Waiting for your approval…'),
        );
        const link = byId<HTMLAnchorElement>('clubEntry');
        link.href = address;
        link.textContent = t('Abrir la página del club para entrar', 'Open the club page to enter');
        link.focus();
        byId('clubCode').textContent = code;
      }, control.signal);
      if (!closed && !control.signal.aborted) connect({ kind: 'account' });
    } catch (error) {
      if (closed || control.signal.aborted) return;
      const refused = error instanceof ClubError && !error.temporary;
      showPanel(
        heading,
        button('retryService', t('Reintentar', 'Retry')) + back,
        refused
          ? t('No se ha aprobado la entrada.', 'The entry was not approved.')
          : errors.offline!(),
      );
    }
  }
  function dashboard(message = label) {
    if (credentialState) {
      showPanel(
        heading,
        button('reconnect', t('Recuperar sala', 'Resume room'), true) +
          button('forgetTicket', t('Olvidar sala', 'Forget room')) +
          back,
        message,
      );
      return;
    }
    const pair = (a: string, b: string) => '<div class="versus">' + a + b + '</div>';
    showPanel(
      heading,
      button('quick', t('Partida rápida', 'Quick match'), true) +
        button('publicRooms', t('Salas públicas', 'Public rooms')) +
        pair(
          button('createRoom', t('Crear privada', 'Private room')),
          button('joinRoom', t('Usar código', 'Join by code')),
        ) +
        pair(
          button('profile', t('Perfil y estadísticas', 'Profile and stats')),
          button('history', t('Historial', 'History')),
        ) +
        button('ranking', t('Clasificación', 'Rankings')) +
        pair(back, button('logout', t('Cerrar sesión', 'Sign out'))),
      message,
    );
    if (register.dataset.invite) joinForm();
  }
  function joinForm() {
    showPanel(
      t('Unirse a sala', 'Join room'),
      '<label>' +
        t('Código privado', 'Private code') +
        '<input id="joinCode" type="password" maxlength="77" autocomplete="off"></label>' +
        button('enterRoom', t('Entrar en sala', 'Join room'), true) +
        goBack,
      label,
    );
    const input = byId<HTMLInputElement>('joinCode');
    input.value = register.dataset.invite ?? '';
    delete register.dataset.invite;
    input.focus();
  }
  function setup(kind: string) {
    category = kind;
    const quick = kind === 'quick';
    showPanel(
      quick
        ? t('Partida rápida', 'Quick match')
        : kind === 'public'
          ? t('Crear pública', 'Create public room')
          : t('Sala privada', 'Private room'),
      rules +
        (quick && account
          ? '<label><input id="ranked" type="checkbox"> ' +
            t('Competitiva · Elo', 'Ranked · Elo') +
            '</label>'
          : '') +
        button(
          'hostGame',
          quick ? t('Buscar partida', 'Find match') : t('Crear sala', 'Create room'),
          true,
        ) +
        goBack,
      quick && !account ? t('Invitado · Partida casual', 'Guest · Casual match') : label,
    );
  }
  function list(type: string, n = 0, f = 'all') {
    page = n;
    filter = f;
    section = type;
    send({ type, page, filter: type === 'ranking' ? undefined : filter });
  }
  type Row = {
    room: string;
    config: { variant: string; style: string };
    occupancy: number;
    label: string;
    rating: number;
    position: number;
    games: number;
    wins: number;
    losses: number;
    ended: number;
    rival: string;
    score: number;
    against: number;
    outcome: number;
    style: string;
    variant: string;
    duration: number;
    category: string;
    pots: number;
    fouls: number;
    change: number;
    forfeit: number;
  };
  function items(rows: Row[], more: boolean) {
    const rooms = section === 'rooms',
      rank = section === 'ranking';
    const title = rooms
      ? t('Salas públicas', 'Public rooms')
      : rank
        ? t('Clasificación', 'Rankings')
        : t('Historial', 'History');
    const choices = rooms
      ? ['all', 'eight', 'nine', 'classic', 'chaos']
      : ['all', 'classic', 'chaos', 'ranked', 'public', 'private', 'quick'];
    const names: Record<string, string> = {
      all: t('Todas', 'All'),
      classic: t('Clásico', 'Classic'),
      chaos: 'Chaos',
      eight: t('Bola 8', '8-ball'),
      nine: t('Bola 9', '9-ball'),
      ranked: t('Competitiva', 'Ranked'),
      quick: t('Rápida', 'Quick'),
      private: t('Privada', 'Private'),
      public: t('Pública', 'Public'),
    };
    const controls = rank
      ? ''
      : '<label>' +
        t('Filtrar', 'Filter') +
        '<select id="filter">' +
        choices.map((x) => '<option value="' + x + '">' + names[x] + '</option>').join('') +
        '</select></label>';
    showPanel(
      title,
      (rooms ? button('createPublic', t('Crear sala pública', 'Create public room'), true) : '') +
        controls +
        '<div id="roomFields"></div><div class="versus">' +
        button('prev', t('Anterior', 'Previous')) +
        button('next', t('Siguiente', 'Next')) +
        '</div>' +
        button('refresh', t('Actualizar', 'Refresh')) +
        goBack,
      (rank ? 'Elo · ' : label + ' · ') + t('Página ', 'Page ') + (page + 1),
    );
    if (!rank) {
      const select = byId<HTMLSelectElement>('filter');
      select.value = filter;
      select.onchange = () => list(section, 0, select.value);
    }
    byId<HTMLButtonElement>('prev').disabled = page === 0;
    byId<HTMLButtonElement>('next').disabled = !more;
    const target = byId('roomFields');
    if (!rows.length)
      target.textContent = rooms
        ? t('No hay salas abiertas. Crea la primera.', 'No open rooms. Create one.')
        : t('Sin partidas para mostrar.', 'No matches to display.');
    for (const row of rows) {
      const el = document.createElement(rooms ? 'button' : 'div');
      el.className = 'onlineRow';
      const desc = document.createElement('small');
      if (rooms) {
        el.dataset.room = row.room;
        el.textContent =
          names[row.config.style] +
          ' · ' +
          names[row.config.variant] +
          ' · ' +
          row.occupancy +
          '/2';
        desc.textContent =
          row.occupancy === 2
            ? t('Completa', 'Full')
            : t('Unirse', 'Join') + ' · ' + row.room.slice(-5);
        (el as HTMLButtonElement).disabled = row.occupancy === 2;
      } else if (rank) {
        el.textContent = '#' + row.position + '   ' + row.label + ' · ' + row.rating + ' Elo';
        desc.textContent =
          row.games +
          t(' partidas · ', ' games · ') +
          row.wins +
          t(' V / ', ' W / ') +
          row.losses +
          t(' D', ' L');
      } else {
        el.textContent =
          (row.outcome === 1
            ? t('Victoria', 'Win')
            : row.outcome === -1
              ? t('Derrota', 'Loss')
              : t('Empate', 'Draw')) +
          ' · ' +
          row.rival +
          ' · ' +
          row.score +
          ' – ' +
          row.against;
        desc.textContent = [
          new Date(row.ended).toLocaleString(),
          names[row.style],
          names[row.variant],
          names[row.category],
          Math.round(row.duration / 1000) + ' s',
          row.pots + t(row.pots === 1 ? ' embocada' : ' embocadas', ' potted'),
          row.fouls + (row.fouls === 1 ? t(' falta', ' foul') : t(' faltas', ' fouls')),
          row.forfeit ? t('Abandono', 'Forfeit') : '',
          row.category === 'ranked' ? row.change + ' Elo' : '',
        ]
          .filter(Boolean)
          .join(' · ');
      }
      el.append(desc);
      target.append(el);
    }
  }
  function stats(s: Record<string, number>) {
    const total = s.games ?? 0,
      wins = s.wins ?? 0;
    const cells = [
      [t('Partidas', 'Games'), total],
      [t('Victorias', 'Wins'), wins],
      [t('Derrotas', 'Losses'), s.losses],
      [t('Abandonos', 'Forfeits'), s.abandons],
      [
        t('Porcentaje de victorias', 'Win rate'),
        (total ? (100 * wins) / total : 0).toFixed(1) + '%',
      ],
      [t('Embocadas', 'Potted'), s.pots],
      [t('Faltas', 'Fouls'), s.fouls],
      [t('Mejor combo', 'Best combo'), s.combo],
      [t('Mejor racha', 'Best streak'), s.streak],
      [t('Récord', 'Best score'), s.best],
      [t('Duración media', 'Mean duration'), s.duration + ' s'],
    ];
    if (account) cells.unshift(['Elo', s.rating]);
    showPanel(
      t('Mi perfil', 'My profile'),
      '<dl class="metrics">' +
        cells.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
        '</dl>' +
        goBack,
      label + ' · ' + t('Solo online · 90 días', 'Online only · 90 days'),
    );
  }
  async function click(e: MouseEvent) {
    const el = (e.target as Element).closest('button'),
      id = el?.id;
    if (el?.dataset.room) send({ type: 'enter', room: el.dataset.room });
    if (id === 'cancelRoom') {
      if (joined) remote.leave();
      else stop(true);
      home();
      return;
    }
    if (id === 'guest') {
      const name = nickname.max(10).safeParse(read('nickname'));
      if (!name.success)
        return set(t('Usa de 1 a 10 letras o números.', 'Use 1–10 letters or digits.'));
      club.forget();
      connect({ kind: 'guest', name: name.data });
    }
    if (id === 'account') void signIn();
    if (id === 'cancelEntry') {
      entry?.abort();
      form();
    }
    if (id === 'retryService') form();
    if (id === 'logout') {
      send({ type: 'logout' });
      keep();
      club.leave();
      stop();
      home();
    }
    if (id === 'reconnect' && credentialState) send({ type: 'recover', ...credentialState });
    if (
      id === 'forgetTicket' &&
      credentialState &&
      (await ask(
        t(
          'Se perderá el acceso hasta que expire la reserva. ¿Continuar?',
          'Lose access until the reservation expires?',
        ),
        t('Olvidar sala', 'Forget room'),
      ))
    ) {
      store();
      dashboard();
    }
    if (id === 'onlineBack') dashboard();
    if (id === 'cancelQueue') send({ type: 'cancel' });
    if (id === 'createRoom') setup('private');
    if (id === 'createPublic') setup('public');
    if (id === 'quick') setup('quick');
    if (id === 'joinRoom') joinForm();
    if (id === 'profile') send({ type: 'profile' });
    if (id === 'publicRooms') list('rooms');
    if (id === 'history' || id === 'ranking') list(id);
    if (id === 'prev' || id === 'next' || id === 'refresh')
      list(section, page + (id === 'prev' ? -1 : id === 'next' ? 1 : 0), filter);
    if (id === 'hostGame') {
      byId<HTMLButtonElement>(id).disabled = true;
      send({
        type: 'open',
        config: {
          variant: value('variant'),
          style: value('style'),
          category: byId<HTMLInputElement>('ranked')?.checked ? 'ranked' : category,
        },
      });
    }
    if (id === 'enterRoom') {
      const code = read('joinCode');
      if (!/^[a-f0-9]{12}\.[a-f0-9]{64}$/.test(code)) return set(errors.invalid!());
      const [room, invitation] = code.split('.');
      send({ type: 'enter', room, invitation });
    }
    if (id === 'ready') {
      byId<HTMLButtonElement>('ready').disabled = true;
      vote('ready');
    }
    if (id === 'copyInvite' || id === 'copyLink') {
      const fallback = () =>
        set(t('Selecciona el código para copiarlo.', 'Select the code to copy it.'));
      const text =
        id === 'copyLink' ? new URL('./', location.href).href + '#invite=' + invite : invite;
      const copied = () => set(t('Invitación copiada', 'Invitation copied'));
      const write = navigator.clipboard?.writeText(text) ?? Promise.reject(Error());
      void write.then(copied, () => (copySelection(text) ? copied() : fallback()));
    }
  }
  function connect(login: object, automatic = false) {
    if (closed) return;
    if (!active) show(`<h2>${heading}</h2><p role="status" id="roomNotice"></p>${back}`);
    set(t('Conectando…', 'Connecting…'));
    authenticated = false;
    reconnect = undefined;
    socket = undefined;
    const current = ++attempt;
    void club.address(endpoint).then(
      (address) => {
        if (!closed && current === attempt) open(address, login, automatic);
      },
      (error) => {
        if (closed || current !== attempt) return;
        if (!(error instanceof ClubError) || error.temporary) return lost();
        // The club closed this pass, for example after a sanction or from the account page.
        keep();
        club.forget();
        fail(errors.expired!(), true);
      },
    );
  }
  function lost() {
    lostAt ||= Date.now();
    // A platform update can take minutes. The server keeps the seat from the moment it returns.
    if (!identity || !credentialState || Date.now() - lostAt > 300000)
      return fail(errors.offline!(), true);
    retrying++;
    remote.enabled = false;
    remote.status = t('Reconectando…', 'Reconnecting…');
    set(remote.status);
    if (active) view.refresh();
    reconnect = () => connect({ kind: 'resume', session: identity }, true);
    timer = window.setTimeout(reconnect, Math.min(8000, 400 * 2 ** retrying));
  }
  function open(address: URL, login: object, automatic: boolean) {
    const ws = (socket = new WebSocket(address));
    let beat = (lastSeen = Date.now());
    heartbeat = window.setInterval(() => {
      const now = Date.now(),
        late = now - beat > 6000;
      beat = now;
      // A hidden tab runs this about once a minute. Its silence says nothing about the network.
      if (!late && now - lastSeen > 8500) {
        ws.close();
        return;
      }
      if (ws.readyState === 1) send({ type: 'ping', time: now });
      const left = Math.ceil((turnEnds - now) / 1000);
      if (turnEnds && left < 45 && remote.enabled && engine.turn === remote.seat)
        set(t('Tu turno caduca en ', 'Your turn ends in ') + Math.max(0, left) + ' s');
    }, 2500);
    ws.onopen = () => send({ type: 'login', protocol: 2, identity: login });
    ws.onclose = () => {
      if (closed || ws !== socket) return;
      clearInterval(heartbeat);
      lost();
    };
    ws.onmessage = (e) => {
      if (closed || ws !== socket) return;
      lastSeen = Date.now();
      try {
        const m = JSON.parse(e.data);
        if (m.v !== 1) throw Error();
        if (m.type === 'authenticated') {
          authenticated = true;
          identity = z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .parse(m.session);
          keep(identity!);
          label = nickname.parse(m.label);
          account = m.account;
          if (automatic && credentialState) send({ type: 'recover', ...credentialState });
          else dashboard();
          return;
        }
        if (m.type === 'searching')
          return showPanel(
            t('Partida rápida', 'Quick match'),
            '<progress class="onlineQueue" aria-label="' +
              t('Buscando', 'Searching') +
              '"></progress>' +
              button('cancelQueue', t('Cancelar', 'Cancel')),
            t('Buscando oponente…', 'Searching for opponent…'),
          );
        if (m.type === 'cancelled') return dashboard(t('Búsqueda cancelada', 'Search cancelled'));
        if (m.type === 'found') return set(t('Partida encontrada', 'Match found'));
        if (m.type === 'profile') return stats(m.stats);
        if (['rooms', 'history', 'ranking'].includes(m.type)) {
          if (section === m.type && page === m.page) items(m.rows, m.more);
          return;
        }
        if (m.type === 'pong') {
          rtt = Math.max(0, Date.now() - m.time);
          set(status);
          return;
        }
        if (m.type === 'preview') {
          if (m.revision === revision && engine.turn !== remote.seat) {
            remote.aim = z
              .object({
                angle: z.number().min(-Math.PI).max(Math.PI),
                power: z.number().min(0.03).max(1),
                spin: z.object({ x: z.number().min(-1).max(1), y: z.number().min(-1).max(1) }),
              })
              .parse(m.data.shot);
          }
          return;
        }
        if (m.type === 'error') {
          const message = errors[m.code]?.() ?? errors.invalid!();
          if (m.code === 'idle') return fail(message);
          if (m.code === 'expired' && !credentialState) {
            keep();
            return fail(message);
          }
          if (!authenticated && m.code === 'denied') {
            keep();
            store();
            return fail(identity ? errors.expired!() : errors.denied!());
          }
          if (!active && authenticated && !joined && m.code !== 'expired')
            return dashboard(message);
          if (
            !active ||
            ['expired', 'denied', 'maintenance', 'invalid', 'sequence'].includes(m.code)
          )
            return fail(message, m.code === 'maintenance');
          remote.enabled = m.code === 'command' || m.code === 'rate';
          if (byId('again')) byId<HTMLButtonElement>('again').disabled = false;
          view.refresh();
          set(message);
          return;
        }
        if (m.type === 'welcome') {
          joined = true;
          seq = 0;
          retrying = lostAt = 0;
          remote.seat = m.seat === 0 ? 'player' : 'cpu';
          store(credential.parse({ room: m.room, ticket: m.ticket }));
          if (m.invitation) invite = m.room + '.' + m.invitation;
          send({ type: 'ping', time: Date.now() });
          return;
        }
        if (m.type === 'closed') {
          if (m.reason === 'maintenance') return fail(errors.maintenance!(), true);
          if (active && m.game && m.forfeit) {
            stop();
            remote.conceded = true;
            remote.enabled = false;
            engine.restore(humanSnapshotSchema.parse(m.game));
            view.open();
            byId('again').hidden = true;
            return;
          }
          return fail(
            m.reason === 'left'
              ? t('El rival ha salido.', 'Opponent left.')
              : m.reason === 'idle'
                ? errors.idle!()
                : errors.expired!(),
          );
        }
        if (
          m.type !== 'state' ||
          m.room !== credentialState?.room ||
          !Number.isSafeInteger(m.revision)
        )
          throw Error();
        const seats = z
          .array(z.object({ name: nickname, ready: z.boolean(), connected: z.boolean() }))
          .min(1)
          .max(2)
          .parse(m.seats);
        const changed = m.revision !== revision;
        if (m.delta !== undefined) {
          if (!baseline || m.base !== revision || m.revision !== revision + 1) {
            remote.enabled = false;
            baseline = undefined;
            ws.close();
            return;
          }
          m.game = applyDuelDelta(baseline, m.delta);
        }
        revision = m.revision;
        if (changed) remote.aim = undefined;
        remote.enabled = !m.waiting && !m.busy;
        turnEnds = remote.enabled && m.left ? Date.now() + m.left : 0;
        remote.status = m.waiting
          ? t('Rival desconectado · Plaza reservada', 'Opponent offline · Seat reserved')
          : m.busy
            ? t('Sincronizando…', 'Synchronizing…')
            : t('Sincronizado', 'Synchronized');
        if (!active && !m.game) {
          show(`<h2>${heading} · ${m.config.style === 'chaos' ? 'Chaos' : t('Clásico', 'Classic')} · ${m.config.variant === 'eight' ? 8 : 9}</h2>
      <p id="roomNotice" role="status"></p>
      ${seats.length === 1 && invite ? '<code id="invitation"></code>' + button('copyInvite', t('Copiar código', 'Copy code')) + button('copyLink', t('Copiar enlace', 'Copy link')) : ''}
      <strong id="seatLabels"></strong>
      ${button('ready', t('Listo', 'Ready'), true)}${back}`);
          byId('seatLabels').textContent = seats
            .map((s) => s.name + (s.ready ? ' ✓' : ''))
            .join(' / ');
          if (byId('invitation')) byId('invitation').textContent = invite;
          byId<HTMLButtonElement>('ready').disabled =
            m.waiting || !!seats[remote.seat === 'player' ? 0 : 1]?.ready;
          set(
            m.waiting
              ? errors.waiting!()
              : t('Partida encontrada · Confirma para empezar', 'Match found · Confirm to start'),
          );
          return;
        }
        if (m.game) {
          const game = (baseline =
            m.delta !== undefined ? m.game : humanSnapshotSchema.parse(m.game));
          if (!active || m.start || m.recovery) {
            engine.suspend();
            session.configure(
              {
                player: { name: seats[0]!.name, color: 'mint' },
                cpu: { name: seats[1]!.name, color: 'coral' },
              },
              remote,
              Math.max(0, Date.now() - m.started),
            );
            engine.restore(game);
            menu.closest<HTMLElement>('.lobby')!.hidden = true;
            active = true;
            view.open();
          } else if (changed && m.play && engine.phase === 'aiming') {
            const play: MatchEvent = m.play;
            engine.present(play.shot, play.events, game);
          } else if (changed) engine.restore(game);
        }
        if (active) {
          set(remote.status);
          if (!byId<HTMLDialogElement>('dialog').open) view.refresh();
        }
      } catch {
        fail(errors.invalid!());
      }
    };
  }
  byId('notice').textContent = '';
  menu.addEventListener('click', click);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  form();
}
