# Operar desde Windows

> **Histórico · SUPERSEDED**. Evidencia del programa de 110 fases. Para jugar o publicar consulta la [guía vigente](../pocket-chaos-production-readiness/README.md). La modalidad LAN y el alojamiento personal dejaron de formar parte del producto.

## Preparar sin exposición

Desde la raíz, con Node 24, pnpm 10.0.0 y una terminal sin elevación, ejecutar `pnpm install --frozen-lockfile`, `pnpm build:multiplayer` y `pnpm multiplayer:doctor`. La prueba `pnpm multiplayer:test` necesita OpenSSL para un certificado efímero de laboratorio. El perfil por defecto de `pnpm multiplayer:local` sirve el juego en [loopback](http://127.0.0.1:4286). También se puede llamar a `.\scripts\multiplayer.ps1 -Mode local`. Ctrl+C detiene el proceso. No se instala ningún servicio.

En otra consola con el mismo perfil, `pnpm multiplayer:status` consulta /status. El host imprime modo, puerto, jugadores, salas, tiempo, memoria y bytes cada 30 segundos. No imprimir variables de entorno ni reenviar la consola con credenciales. Consultar el [ejemplo sin secretos](host.env.example). Las variables son del proceso. No hay carga automática de .env. Usar una sesión privada y un gestor de secretos. No incluir claves en argumentos, historial, capturas ni commits.

| Variable con prefijo IGNITE_ | Valor y comprobación |
| --- | --- |
| NETWORK_MODE | local, lan u online. Debe coincidir con el comando. Para doctor y status selecciona el perfil |
| BIND_HOST, PORT | 127.0.0.1 y 4286 por defecto. Puerto entre 1024 y 65535. LAN exige la IPv4 privada concreta del adaptador autorizado |
| PUBLIC_URL | Origen exacto, sin ruta ni barra final. LAN exige HTTPS con la dirección privada y puerto. Online requiere nombre HTTPS, con puerto si procede |
| ALLOWED_HOSTS, ALLOWED_ORIGINS | Un host con puerto y un origen. Se derivan de PUBLIC_URL. Si se indican, deben coincidir exactamente |
| TLS_CERT, TLS_KEY | Rutas privadas a la cadena PEM y su clave. Deben corresponderse y cubrir SAN y fechas. El navegador debe confiar en la CA |
| ACCESS_KEY | Secreto de creación de 32 a 128 caracteres alfanuméricos, guion o guion bajo, obligatorio fuera de local |
| MAX_CONNECTIONS, MAX_ROOMS, ROOM_CAPACITY | 16, 4 y 2 por defecto. Máximo 256 conexiones y 128 salas. Mantener el valor de desarrollo hasta medir capacidad |
| SESSION_TTL, RECONNECT_TIMEOUT | 7200 y 90 segundos. Límites 60–86400 y 5–600. La gracia no puede superar la vida de la sala |
| PERSISTENCE_ENABLED, STORAGE_KEY | false por defecto. Para true se exige otro secreto independiente, con las mismas restricciones de formato |
| LOG_LEVEL | info o error |
| ALLOW_ONLINE | Definir private-test exclusivamente tras autorizar una prueba privada |

## LAN física pendiente

Obtener autorización del administrador y elegir una red privada sin aislamiento. Revisar localmente el adaptador con Get-NetIPConfiguration sin copiar la salida en GitHub. Este equipo declaró perfil público. No cambiarlo automáticamente. Con un certificado válido para la IP y una CA de confianza en ambos equipos, configurar NETWORK_MODE=lan, BIND_HOST, PUBLIC_URL, TLS_CERT, TLS_KEY y ACCESS_KEY con el prefijo indicado. Verificar doctor, ejecutar `pnpm multiplayer:lan` y abrir el origen en ambos navegadores. Si es necesario, solicitar a un administrador una excepción de entrada TCP temporal solo para ese puerto, perfil privado, interfaz y equipos concretos. Retirarla al terminar. No modificar el router.

## Online privado pendiente

Recomiendo una VPN privada entre los dos equipos y un proxy HTTPS accesible solo a los miembros autorizados. Mantener IGNITE en loopback con TLS. En el proxy preservar Host, Origin y Upgrade de /sync sobre HTTP/1.1, verificar certificado y SNI del upstream, establecer límites y timeout de lectura superior al heartbeat. Restringir la ruta al proceso de IGNITE y exigir lista de dispositivos. Nunca aceptar certificados inválidos.

- [Tailscale Personal](https://tailscale.com/pricing) publica uso individual no comercial gratuito hasta seis usuarios. Exige cuentas y autorización. Confirmar elegibilidad del club antes de usarlo. No asumir que una organización entra en Personal. [WireGuard para Windows](https://github.com/WireGuard/wireguard-windows/blob/master/README.md) ofrece un cliente MIT y [WireGuard](https://www.wireguard.com/) permite gestionar claves entre pares. Requiere resolver rutas y disponibilidad de un extremo alcanzable. Priorizar una red privada ya autorizada por el centro.
- [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/) necesita cuenta y dominio en Cloudflare para publicar aplicaciones. [cloudflared](https://github.com/cloudflare/cloudflared/blob/master/LICENSE) usa Apache 2.0. [Zero Trust Free](https://www.cloudflare.com/plans/) muestra hasta 50 usuarios, sin cubrir el coste de adquirir un dominio. Exigir Access y controles de origen. [WebSocket](https://developers.cloudflare.com/network/websockets/) puede cerrarse por inactividad o mantenimiento. Los [túneles rápidos](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) son públicos de prueba, sin garantía de servicio. No se activaron.
- Acceso directo requeriría conectividad IPv4 pública o IPv6 enrutable, revisar CGNAT y NAT, DNS, certificados, proxy y firewall. No recomendado en este equipo.

Cuando se autorice, comprobar red privada y certificados primero. Usar NETWORK_MODE=online, BIND_HOST de loopback, PUBLIC_URL del proxy privado, claves, certificados y ALLOW_ONLINE. Ejecutar doctor y `pnpm multiplayer:online`. El comando no crea la VPN, DNS, proxy ni túnel. En los dos equipos abrir la URL de confianza y probar partida, recarga, interrupción y revancha antes de aprobar el acceso.

## Recuperar y actualizar

Si el host se suspende, pierde red, se apaga o cambia de IP, los clientes pueden perder el enlace. Con el servidor activo la plaza se conserva durante la gracia. Si se reinicia sin persistencia se pierden las salas. Con persistencia, detener antes de copiar .ignite/private-rooms del perfil y proteger por separado la clave. Solo restaurar el último conjunto coherente, sin copias antiguas que pudieran reactivar tickets revocados. No reanudar archivos manipulados. Recuperar la última revisión estable y volver a entrar desde la misma pestaña. La espera anterior a la primera partida no se persiste. Un cambio de origen impide recuperar sessionStorage. Revalidar URL y TLS si cambia la dirección. Para actualizar, parar, guardar copia, revisar rama y versión, repetir instalación congelada, pruebas, build y doctor. Sin migración automática de checkpoints futuros.
