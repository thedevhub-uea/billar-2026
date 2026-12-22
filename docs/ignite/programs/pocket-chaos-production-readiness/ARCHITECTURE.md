# Arquitectura de juego y servicio

```text
Navegador, dentro del sandbox de la plataforma
  ├─ CPU y local → MatchSession → GameEngine, solver y reglas en un worker del navegador
  └─ Online → HTTPS y WSS bajo la misma ruta
                     ↓
       Cloudflare → Nginx → Django autoriza cada petición
                     ↓
       Contenedor · node service/main.mjs serve
         ├─ archivos del juego, verificados al arrancar
         └─ Hub → SessionAuthority → adaptador de duelo
                    ↓                      ↓
            SQLite en /data          2 workers con el solver
                    ↓
            copias en /data/online/backups
```

El cliente reutiliza la mesa, controles, cámaras, sonido, efectos y resultados de Pocket Chaos. Al apuntar comparte una previsualización. El servidor decide si la orden corresponde al jugador, secuencia, revisión y fase. Un worker usa las reglas y el solver de 480 Hz. El intervalo de mantenimiento es de 30 Hz. Las cámaras y la frecuencia de presentación quedan en cada navegador.

El estado inicial y la recuperación son completos. Las revisiones siguientes pueden omitir las bolas sin cambios y, en el protocolo 2, las propiedades de dominio que mantengan su valor. Se conservan las transiciones explícitas a null. El cliente exige la base correcta, reconstruye la reproducción completa a partir del tiro y aplica el estado final oficial. Un salto de revisión provoca la reconexión. Los contactos repetitivos se agrupan únicamente al construir la reproducción de un tiro de más de 480 eventos. Se conserva el impacto más intenso por pareja e intervalo, todos los embocados y el tick final. Las reglas reciben la serie original.

El SDK exporta SessionAuthority con adaptadores opcionales de identidad, cierre y persistencia. El transporte y el pool residen en los scripts de IGNITE. El juego aporta reglas, validación de tiros, esquema de estado y marcador. El paquete del servidor usa matemáticas vectoriales y cuaterniones, sin renderer. Las plantillas independientes mantienen networking y Rapier opcionales.

## Ciclo de vida

La conexión empieza sin identidad. El inicio de sesión concede una identidad temporal y una conexión activa. Abrir o entrar reserva una plaza. La cola agrupa por categoría, variante y estilo, con margen Elo inicial de 150 y ampliación de 100 por cada diez segundos. Caduca a los dos minutos. Las privadas requieren invitación. La lista pública devuelve cinco entradas por página. Se revalida el acceso en el momento de ocupar la plaza.

Ambos listos inician una partida con semilla de servidor. Resolución, reproducción y espera de rival impiden el tiro siguiente. El fin permite revancha por acuerdo. El cierre voluntario durante una partida concede victoria al otro. Una desconexión reserva plaza por 90 s por defecto. Tras reinicio se anula sin derrota si no regresan ambos. Las salas que aún no habían empezado y la cola se vuelven a crear. La caducidad total de una sala no atribuye derrota.

## Datos

El adaptador SQLite usa el esquema 3 y separa sesiones, jugadores, salas, partidas y resultados. Cada revisión confirmada escribe un checkpoint autenticado. La misma transacción incluye resultado y dos actualizaciones de jugador cuando procede. La clave de partida procede de sala y semilla. Una repetición del cierre no vuelve a sumar. No hay escrituras por paso físico. El proceso opera como único escritor en disco local. Las copias se hacen con el servicio en marcha. Restaurar exige pararlo.

## Recuperación

El proceso abre la web de inmediato y prepara Online aparte: base, workers y unos tiros reales para calentar el solver. Si algo falla, retira la parte online, deja la web publicada y lo vuelve a intentar con esperas crecientes. Un worker caído se sustituye sin tocar las salas. Si cae el proceso, lo reinicia Docker y las partidas continúan desde la última revisión guardada.

Un turno sin jugar durante 180 segundos pierde la partida. El reloj no se reinicia al reconectar y se detiene mientras una plaza está reservada.
