import { z } from 'zod';
import {
  nickname,
  type MatchSession,
  type RemoteAuthority,
  type MatchEvent,
} from '../match-session';
import { humanSnapshotSchema } from '../storage/save-schema';
import { applyDuelDelta } from '../adapters/ignite/duel-delta';
import { byId, t, button, value } from './preferences';
import type { mountMatch } from './match-view';

const errors: Record<string, () => string> = {
  invalid: () => t('Formato o versión incompatible.', 'Invalid format or version.'),
  denied: () =>
    t('Acceso denegado. Comprueba la invitación.', 'Access denied. Check the invitation.'),
  rate: () =>
    t('Espera un instante antes de volver a tirar.', 'Wait a moment before shooting again.'),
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
      'Servidor no disponible. Comprueba que el anfitrión siga conectado.',
      'Server unavailable. Check that the host is online.',
    ),
};
const key = 'ignite.resume.v1';
const read = (id: string) => byId<HTMLInputElement>(id).value.trim();
const credential = z.strictObject({
  room: z.string().regex(/^[a-f0-9]{12}$/),
  ticket: z.string().regex(/^[a-f0-9]{64}$/),
});
function stored() {
  try {
    return credential.parse(JSON.parse(sessionStorage.getItem(key) ?? 'null'));
  } catch {
    return undefined;
  }
}

export function privateDuel(
  mode: 'lan' | 'online',
  session: MatchSession,
  view: ReturnType<typeof mountMatch>,
  show: (html: string) => void,
  home: () => void,
  rules: string,
) {
  const { engine } = session;
  const online = mode === 'online';
  const heading = online ? 'Online' : 'LAN';
  const back = button('cancelRoom', t('Volver', 'Back'));
  const menu = byId('menu');
  let status = '',
    invite = '',
    active = false,
    closed = false,
    retrying = 0,
    revision = 0,
    seq = 0,
    rtt = 0,
    lastSeen = 0;
  let socket: WebSocket | undefined, timer: number | undefined, heartbeat: number | undefined;
  let credentialState = stored();
  let baseline: ReturnType<typeof humanSnapshotSchema.parse> | undefined;
  let delta = false;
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
    try {
      if (credentials) sessionStorage.setItem(key, JSON.stringify(credentials));
      else sessionStorage.removeItem(key);
    } catch {
      set(t('Recarga sin recuperación.', 'Reload recovery unavailable.'));
    }
  };
  function stop(keepTicket = false) {
    if (closed) return;
    closed = true;
    if (!keepTicket) store();
    clearInterval(heartbeat);
    clearTimeout(timer);
    socket?.close();
    socket = undefined;
    menu.removeEventListener('click', click);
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
  function form() {
    show(`<h2>${heading}</h2><p id="roomNotice" role="status">${t('Comprobando servidor…', 'Checking server…')}</p>
  <details id="hostAddress" open><summary>${t('Cambiar servidor', 'Change host')}</summary>
  <label>${t('Dirección del anfitrión', 'Host address')}<input id="endpoint" type="url" autocomplete="off"></label>
  ${button('connectHost', t('Abrir servidor', 'Open host'))}</details>
  <section id="roomForm" hidden>
   <label>${t('Nombre', 'Name')}<input id="nickname" maxlength="18"></label>
   <div class="versus">${button('createRoom', t('Crear partida', 'Create game'))}${button('joinRoom', t('Unirse', 'Join'))}</div>
   <div id="roomFields"></div>
  </section>
  ${back}`);
    byId<HTMLInputElement>('endpoint').value = location.origin;
    const marker = byId('roomNotice');
    void fetch('/status', {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(3500),
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!marker.isConnected || closed) return;
        if (data.version !== 1) return set(errors.invalid!());
        delta = data.delta === true;
        if (data.maintenance) return set(errors.maintenance!());
        if (data.mode !== 'local' && data.mode !== mode)
          return set(t('Elige el perfil del servidor.', 'Choose the server profile.'));
        if (data.mode === 'local' && location.hostname !== '127.0.0.1') throw Error();
        if (data.mode !== 'local' && location.protocol !== 'https:') throw Error();
        set(
          data.mode === 'local'
            ? t('Prueba local · Solo este equipo', 'Loopback test · This computer only')
            : t('Anfitrión conectado', 'Host online'),
        );
        byId<HTMLDetailsElement>('hostAddress').open = false;
        byId('roomForm').hidden = false;
        if (credentialState)
          byId('roomForm').insertAdjacentHTML(
            'afterbegin',
            button('reconnect', t('Recuperar sala', 'Resume room'), true) +
              button('forgetTicket', t('Olvidar sala', 'Forget room')),
          );
      })
      .catch(() => {
        if (marker.isConnected) set(errors.offline!() + ' · pnpm multiplayer:' + mode);
      });
  }
  function click(e: MouseEvent) {
    const id = (e.target as Element).closest('button')?.id;
    if (id === 'cancelRoom') {
      if (!socket && credentialState) {
        menu.removeEventListener('click', click);
        closed = true;
      } else remote.leave();
      home();
    }
    if (id === 'connectHost') {
      try {
        const url = new URL(read('endpoint'));
        if (
          url.href !== url.origin + '/' ||
          !(
            url.protocol === 'https:' ||
            (!online && location.protocol === 'http:' && url.origin.startsWith('http://127.0.0.1:'))
          )
        )
          throw Error();
        location.assign(url.origin);
      } catch {
        set(
          t(
            'Usa una dirección HTTPS sin credenciales ni ruta.',
            'Enter an HTTPS origin without credentials or path.',
          ),
        );
      }
    }
    if (id === 'createRoom' || id === 'joinRoom') {
      for (const field of ['createRoom', 'joinRoom'])
        byId(field).setAttribute('aria-pressed', String(field === id));
    }
    if (id === 'createRoom')
      byId('roomFields').innerHTML =
        rules +
        `<label>${t('Clave del anfitrión · opcional en loopback', 'Host key · optional on loopback')}<input id="access" type="password" maxlength="128" autocomplete="off"></label>` +
        button('hostGame', t('Crear sala', 'Create room'), true);
    if (id === 'joinRoom')
      byId('roomFields').innerHTML =
        `<label>${t('Código e invitación', 'Room and invitation')}<input id="joinCode" type="password" maxlength="77" autocomplete="off"></label>` +
        button('enterRoom', t('Entrar en sala', 'Enter room'), true);
    if (id === 'forgetTicket' && !socket && credentialState) {
      if (
        window.confirm(
          t(
            'Perderás el acceso a la sala guardada. ¿Continuar?',
            'You will lose access to the saved room. Continue?',
          ),
        )
      ) {
        store();
        form();
      }
    }
    if (id === 'reconnect' && credentialState) connect({ type: 'resume', ...credentialState });
    if (id === 'hostGame' || id === 'enterRoom') {
      const name = nickname.safeParse(read('nickname'));
      if (!name.success)
        return set(
          t('Escribe un nombre de 1 a 18 caracteres.', 'Enter a name of 1–18 characters.'),
        );
      if (credentialState)
        return set(
          t(
            'Recupera tu sala y sal antes de crear otra.',
            'Resume and leave your previous room first.',
          ),
        );
      if (id === 'hostGame')
        connect({
          type: 'create',
          access: read('access'),
          name: name.data,
          config: { variant: value('variant'), style: value('style') },
        });
      else {
        const code = read('joinCode');
        if (!/^[a-f0-9]{12}\.[a-f0-9]{64}$/.test(code)) return set(errors.invalid!());
        const [room, invitation] = code.split('.');
        connect({ type: 'join', name: name.data, room, invitation });
      }
    }
    if (id === 'ready') {
      byId<HTMLButtonElement>('ready').disabled = true;
      vote('ready');
    }
    if (id === 'copyInvite') {
      const fallback = () =>
        set(t('Selecciona el código para copiarlo.', 'Select the code to copy it.'));
      if (!navigator.clipboard) return fallback();
      void navigator.clipboard
        .writeText(invite)
        .then(() => set(t('Invitación copiada', 'Invitation copied')), fallback);
    }
  }
  function connect(login: object) {
    if (closed) return;
    if (!active) show(`<h2>${heading}</h2><p role="status" id="roomNotice"></p>${back}`);
    set(t('Conectando…', 'Connecting…'));
    const ws = (socket = new WebSocket(location.origin.replace(/^http/, 'ws') + '/sync'));
    lastSeen = Date.now();
    heartbeat = window.setInterval(() => {
      if (Date.now() - lastSeen > 8500) {
        ws.close();
        return;
      }
      if (ws.readyState === 1) send({ type: 'ping', time: Date.now() });
    }, 2500);
    ws.onopen = () => send(delta ? { ...login, delta: true } : login);
    ws.onclose = () => {
      if (closed || ws !== socket) return;
      clearInterval(heartbeat);
      if (!credentialState || ++retrying > 10) return fail(errors.offline!(), true);
      remote.enabled = false;
      remote.status = t('Reconectando…', 'Reconnecting…');
      set(remote.status);
      if (active) view.refresh();
      timer = window.setTimeout(
        () => connect({ type: 'resume', ...credentialState }),
        Math.min(8000, 400 * 2 ** retrying),
      );
    };
    ws.onmessage = (e) => {
      if (closed || ws !== socket) return;
      lastSeen = Date.now();
      try {
        const m = JSON.parse(e.data);
        if (m.v !== 1) throw Error();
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
          seq = 0;
          retrying = 0;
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
            m.reason === 'left' ? t('El rival ha salido.', 'Opponent left.') : errors.expired!(),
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
            delta = false;
            ws.close();
            return;
          }
          m.game = applyDuelDelta(baseline, m.delta);
        }
        revision = m.revision;
        if (changed) remote.aim = undefined;
        remote.enabled = !m.waiting && !m.busy;
        remote.status = m.waiting
          ? t('Rival desconectado · Plaza reservada', 'Opponent offline · Seat reserved')
          : m.busy
            ? t('Sincronizando…', 'Synchronizing…')
            : t('Sincronizado', 'Synchronized');
        if (!active && !m.game) {
          show(`<h2>${heading} · ${m.config.style === 'chaos' ? 'Chaos' : t('Clásico', 'Classic')} · ${m.config.variant === 'eight' ? 8 : 9}</h2>
      <p id="roomNotice" role="status"></p><code id="roomAddress"></code>
      ${seats.length === 1 && invite ? '<code id="invitation"></code>' + button('copyInvite', t('Copiar invitación', 'Copy invitation')) : ''}
      <strong>${seats.map((s) => s.name + (s.ready ? ' ✓' : '')).join(' / ')}</strong>
      ${button('ready', t('Listo', 'Ready'), true)}${back}`);
          byId('roomAddress').textContent = location.origin;
          if (byId('invitation')) byId('invitation').textContent = invite;
          byId<HTMLButtonElement>('ready').disabled =
            m.waiting || !!seats[remote.seat === 'player' ? 0 : 1]?.ready;
          set(m.waiting ? errors.waiting!() : t('Confirma para empezar', 'Confirm to start'));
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
  menu.addEventListener('click', click);
  form();
}
