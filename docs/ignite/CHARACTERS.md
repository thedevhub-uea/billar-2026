# Personajes y plataformas / Characters and platforms

ES · El controlador mantiene el apoyo cinemático, limita el movimiento horizontal con barrido en superficies planas y propaga el cambio de posición al reaparecer. Usar move antes de step. El suelo giratorio se verifica a 60 Hz en un cuarto de vuelta, con error horizontal menor de 5 cm. La prueba de muro impide atravesarlo.

EN · The controller accounts for Rapier transport on flat kinematic supports. Tests exercise a rotating carrier, a wall, a 15 cm curb, jump grace, buffered input and the complete Obby checkpoint route. Tilted moving supports and physical devices still need review.

ES · Crea Character tras PhysicsScene. Regístralo con stage.own y enlaza body al modelo con bind. Llama a move(dt,x,z,salto) una vez por paso fijo. Usa take para consumir el salto una sola vez. La cápsula tiene radio 0,32 m y tramo recto de 1 m. La tolerancia tras dejar el suelo es 100 ms y el búfer 120 ms.

EN · For the obby, place fixed blocks first. Move kinematic bodies with setNextKinematicTranslation or setNextKinematicRotation. Use a sensor per checkpoint. Compare both collider handles, save the spawn on entry and call respawn below the course. Autostep is 28 cm, slope limit 45 degrees. Camera obstruction uses a ray, so wide near planes may clip corners.

[Ejemplo ejecutable / Runnable example](../../src/labs/obby.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
