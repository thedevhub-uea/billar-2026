# Requisitos no funcionales (RNF)

| ID | Categoría | Requisito | Criterio medible | Tareas |
|---|---|---|---|---|
| RNF-01 | Coste | Ningún servicio de pago obligatorio | Lista de dependencias y servicios con licencia libre o gratuita | Todas |
| RNF-02 | Física | Resultado independiente de los FPS | El mismo tiro a 30, 60 y 144 FPS da las mismas posiciones finales (tolerancia de 1e-6 m en el mismo navegador) | T2-03, T2-05 |
| RNF-03 | Rendimiento | Fluidez | 60 FPS en el equipo de referencia del aula con calidad alta; al menos 30 FPS con calidad baja | T2-06, T2-20 |
| RNF-04 | Rendimiento | CPU sin bloquear la interfaz | La CPU decide en 2 s o menos (nivel difícil) y la UI no se congela | T2-11 |
| RNF-05 | Arquitectura | Núcleo independiente | `physics/`, `rules/`, `scoring/`, `run/` y `ai/` no importan DOM, React ni Three.js (lo comprueba una regla de lint) | T2-01, T2-02 |
| RNF-06 | Calidad | Tests | Cobertura de al menos el 80 % en `physics`, `rules`, `scoring` y `run`; CI en verde para poder fusionar | T2-01, todas |
| RNF-07 | Reproducibilidad | Semillas | Misma semilla, versión y entradas dan los mismos eventos | T2-05, T2-14 |
| RNF-08 | Accesibilidad | Ajustes y lectura | Volumen, reducción de movimiento, intensidad de efectos; números visibles en las bolas; nada se distingue solo por el color | T1-11 |
| RNF-09 | Accesibilidad | Contraste | El texto del HUD cumple WCAG AA (4,5:1) | T1-01, T1-11 |
| RNF-10 | Portabilidad | Navegadores | Últimas 2 versiones de Chrome, Firefox y Edge en Windows, macOS y Linux. Móvil: se intentará, no se garantiza | T2-20 |
| RNF-11 | Offline | Local | Funciona sin red tras la primera carga (PWA). No se usan CDN en ejecución | T2-20 |
| RNF-12 | Seguridad | API | Autenticación por sesión y CSRF; el servidor no acepta saldos ni puntuaciones absolutas enviados por el cliente | T2-18, T2-19 |
| RNF-13 | Seguridad | Secretos | Ninguna clave en el repositorio; `.env.example` y escaneo de secretos en CI | T2-01, T2-21 |
| RNF-14 | Datos | Guardado | Esquema versionado con migraciones; la importación rechaza JSON inválido | T2-17 |
| RNF-15 | Datos | Privacidad | Solo se guarda usuario, email opcional y progreso; se puede borrar la cuenta | T2-18 |
| RNF-16 | Licencias | Assets | Manifiesto de licencias de cada asset y dependencia; no se copia código sin licencia | T1-12, T2-21 |
| RNF-17 | Mantenibilidad | Estilo | ESLint + Prettier + TypeScript estricto; PR pequeños (menos de 400 líneas, de forma orientativa) | T2-01 |
| RNF-18 | Operación | Servidor del club | No se degradan otros servicios: límites de recursos, logs rotados y copias de seguridad probadas | T2-21 |
| RNF-19 | UX | Tiempo de carga | Primer frame jugable en 5 s o menos con una conexión doméstica | T2-20 |
| RNF-20 | UX | Robustez | Si se pierde el contexto WebGL, se recupera sin perder la partida | T2-20 |
