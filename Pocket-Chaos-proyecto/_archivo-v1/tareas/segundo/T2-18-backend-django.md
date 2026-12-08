# 🗄️ El servidor del club

**Para:** alguien de 2º con ganas de backend · **Duración aproximada:** tres o cuatro semanas · *Ficha T2-18*

El juego funciona perfectamente sin Internet, pero hay jugadores que querrán llevarse su progreso a otro ordenador, y en el futuro habrá clasificaciones. Para eso necesitamos un servidor en la máquina del club que guarde cuentas y progreso. Tu reto es construirlo **seguro y sencillo**.

**Lo que hay que conseguir:**
- Cuentas de usuario: registrarse, entrar, salir y borrar la cuenta (con los mínimos datos personales posibles).
- Guardar el progreso permanente (desbloqueos, logros y récords) y las runs terminadas.
- Las Fichas, con una regla de oro: **el servidor nunca se cree un saldo que le mande el jugador**. Guarda cada movimiento (has ganado tantas, has gastado tantas) y el saldo se calcula a partir de ahí. Así nadie puede regalarse un millón.
- Que nadie pueda ver ni tocar el progreso de otro, y que repetir un envío por error no duplique nada.
- Un panel de administración para gestionar usuarios.
- Que se pueda levantar en local con unos pocos pasos, con una base de datos sencilla para desarrollar y PostgreSQL para el servidor de verdad.

**Tú decides cómo:** la propuesta es Django con Django REST Framework, porque es gratuito y muy completo. Tienes un primer borrador de rutas en `docs/05`.

**Sabrás que está bien cuando…** un compañero intente hacer trampas con las Fichas o leer el progreso de otro y no lo consiga.

**Un consejo:** puedes empezar cuando quieras, pero no hay prisa. El juego tiene que ser divertido antes de que haga falta sincronizarlo.
