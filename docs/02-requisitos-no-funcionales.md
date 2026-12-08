# Requisitos no funcionales (RNF)

| ID | Categoría | Requisito | Criterio medible | Tareas |
|---|---|---|---|---|
| RNF-01 | Coste | Ningún servicio de pago obligatorio | Lista de dependencias y servicios con licencia libre o gratuita | Todas |
| RNF-02 | Física | Resultado independiente de los FPS | El mismo tiro a 30, 60 y 144 FPS da las mismas posiciones finales (tolerancia de 1e-6 m en el mismo navegador) | Física |
| RNF-03 | Rendimiento | Fluidez | 60 FPS en el equipo de referencia del aula con calidad alta; al menos 30 FPS con calidad baja | Gráficos |
| RNF-04 | Rendimiento | CPU sin bloquear la interfaz | La CPU decide en 2 s o menos (nivel difícil) y la UI no se congela | Reglas y CPU |
| RNF-05 | Arquitectura | Núcleo independiente | `physics/`, `rules/`, `scoring/`, `run/` y `ai/` no importan DOM, React ni Three.js (lo comprueba una regla de lint) | Infraestructura |
| RNF-06 | Calidad | Tests | Cobertura de al menos el 80 % en `physics`, `rules`, `scoring` y `run`; CI en verde para poder fusionar | Infraestructura, todas |
| RNF-07 | Reproducibilidad | Semillas | Misma semilla, versión y entradas dan los mismos eventos | Física, Roguelike |
| RNF-08 | Accesibilidad | Ajustes y lectura | Volumen, reducción de movimiento, intensidad de efectos; números visibles en las bolas; nada se distingue solo por el color | Arte y sonido |
| RNF-09 | Accesibilidad | Contraste | El texto del HUD cumple WCAG AA (4,5:1) | Interfaz, Arte y sonido |
| RNF-10 | Portabilidad | Navegadores | Últimas 2 versiones de Chrome, Firefox y Edge en Windows, macOS y Linux. Móvil: se intentará, no se garantiza | Infraestructura |
| RNF-11 | Offline | Local | Funciona sin red tras la primera carga (PWA). No se usan CDN en ejecución | Infraestructura |
| RNF-12 | Seguridad | API | Autenticación por sesión y CSRF; el servidor no acepta saldos ni puntuaciones absolutas enviados por el cliente | Infraestructura |
| RNF-13 | Seguridad | Secretos | Ninguna clave en el repositorio; `.env.example` y escaneo de secretos en CI | Infraestructura |
| RNF-14 | Datos | Guardado | Esquema versionado con migraciones; la importación rechaza JSON inválido | Infraestructura |
| RNF-15 | Datos | Privacidad | Solo se guarda usuario, email opcional y progreso; se puede borrar la cuenta | Infraestructura |
| RNF-16 | Licencias | Assets | Manifiesto de licencias de cada asset y dependencia; no se copia código sin licencia | Arte y sonido, Infraestructura |
| RNF-17 | Mantenibilidad | Estilo | ESLint + Prettier + TypeScript estricto; PR pequeños (menos de 400 líneas, de forma orientativa) | Infraestructura |
| RNF-18 | Operación | Servidor del club | No se degradan otros servicios: límites de recursos, logs rotados y copias de seguridad probadas | Infraestructura |
| RNF-19 | UX | Tiempo de carga | Primer frame jugable en 5 s o menos con una conexión doméstica | Infraestructura |
| RNF-20 | UX | Robustez | Si se pierde el contexto WebGL, se recupera sin perder la partida | Gráficos |
