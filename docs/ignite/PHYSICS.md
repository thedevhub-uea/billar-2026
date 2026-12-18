# Física / Physics

ES · PhysicsScene.create(stage) registra un mundo opcional. En block, posición y tamaño completo van en metros. Y es vertical, la gravedad inicial vale −9,81 m/s². Usa kind dynamic y mass en kg, el tipo predeterminado es fixed. Usa ccd para objetos pequeños rápidos. El material de contacto es independiente del visual. Evita mezclar estados de distintas versiones de Rapier.

EN · The stage owns the world. World.add via PhysicsWorld accepts boxes, spheres, capsules, cylinders, hulls and static terrain or triangles. Use world.raw for compound colliders, contact filters, debug geometry and joints. Queries see the last step. Save world.snapshot() between steps and restore into a new PhysicsWorld with create(undefined, bytes). Rebind controllers and scene nodes. Keep seed and ordered inputs separately. The billiard solver remains independent.

[Ejemplo ejecutable / Runnable example](../../src/labs/physics.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
