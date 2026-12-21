# Datos y privacidad

Se guarda un seudónimo de cuenta derivado del emisor y del identificador opaco, con HMAC ligado a la instalación. La etiqueta pública deriva del seudónimo. Para invitados se crea un identificador aleatorio y una etiqueta que incorpora el alias elegido. Avisar al jugador de que evite datos reales en el alias. El servicio de partidas no solicita contraseñas ni recibe un directorio de usuarios.

| Datos | Acceso y finalidad | Conservación implementada |
| --- | --- | --- |
| Afirmación de cuenta | Pasarela y servicio durante verificación. Solo se conserva el nonce hasta su vencimiento | Vigencia máxima 60 s |
| Sesión y ticket | sessionStorage por ruta en la pestaña. Digest en servidor. La rotación revoca el anterior | Sesión máxima 4 h, sala por defecto 2 h y recuperación hasta 90 s tras desconexión |
| Estado y participantes | Jugadores de la sala y operador autorizado para recuperación | Checkpoint durante partida y hasta el cierre o vencimiento procesado |
| Resultados, oponente, reglas, fecha, duración y puntuación | Ambos participantes ven su historial. Estadísticas privadas por jugador | Ventana de 90 días con purga periódica |
| Clasificación | Sesiones autenticadas, incluidos invitados. Etiqueta, puesto, Elo y balance de partidas competitivas | Se muestra a cuentas con resultados competitivos conservados. El Elo acumulado se mantiene con el perfil |
| Perfil | Servicio y propio jugador. El alias se comparte con rivales | Retirada tras 90 días sin actividad cuando ya no lo referencian resultados o sesiones |
| Diagnóstico | Operación. Totales agregados sin tokens, nombres ni IP en el servicio | El supervisor y las copias necesitan plazos aprobados por el operador |

Los invitados pueden perder el acceso a su historial antes de que se purgue. Cerrar sesión revoca la sesión, sin borrar resultados de los rivales. Los datos locales de CPU y hot-seat permanecen separados. El usuario puede borrar esos guardados desde el almacenamiento del navegador.

Antes de habilitar cuentas, el responsable de privacidad debe aprobar el aviso, finalidad, plazos de logs y copias, base de acceso, procedimiento de identificación, exportación restringida al titular y supresión o anonimización referencial sin exponer a los rivales. El servicio no ofrece una API pública de administración ni autoservicio de derechos. Una solicitud debe tramitarse por el operador autorizado con copia previa y control de integridad posterior. Falta revisión jurídica humana.
