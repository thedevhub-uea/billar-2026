# 🌍 Publicar el juego en el servidor del club

**Para:** alguien de 2º con acceso autorizado al servidor · **Duración aproximada:** un par de semanas · *Ficha T2-21*

Llega el gran momento: que cualquiera pueda jugar a Pocket Chaos entrando en una dirección web del club. Pero ese servidor también aloja otros proyectos, así que hay que hacerlo con cuidado: que nuestro juego no moleste a nadie, que esté protegido y que, si algo sale mal, podamos volver atrás.

**Antes de tocar nada:** habla con quien gestiona el servidor. Apuntad qué recursos tiene, qué hay instalado y qué otros servicios corren ahí, y consigue su **permiso por escrito**. Sin eso, no se despliega.

**Lo que hay que conseguir:**
- El juego accesible con su dirección web y con conexión segura (HTTPS gratuito con Let's Encrypt).
- El servidor del juego funcionando de forma estable, con sus límites para no comerse la máquina.
- Las contraseñas y claves fuera del código, la base de datos sin exponer a Internet y el modo de depuración apagado.
- Copias de seguridad diarias de la base de datos y, muy importante, haber probado al menos una vez a **restaurarlas**.
- Una forma de publicar versiones nuevas con aprobación y de volver a la anterior si algo falla.
- La lista de licencias de todo lo que usamos.

**Sabrás que está bien cuando…** otra persona del club pueda seguir tu guía y repetir el despliegue sin preguntarte, y cuando hayáis recuperado una copia de seguridad en un ordenador limpio.
