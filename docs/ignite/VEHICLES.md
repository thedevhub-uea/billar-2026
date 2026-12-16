# Conducción / Vehicles

ES · Registra Vehicle con stage.own después de crear el mundo. En fixed pasa dt, acelerador y giro entre −1 y 1, freno entre 0 y 1 y freno de mano opcional. Avanza hacia −Z. La rueda delantera está en −Z. Elige front, rear o all. Ajusta la fricción del suelo antes de probar curvas.

EN · Bind the chassis, read suspension length and wheel rotation during late updates. Four suspension rays are cheaper to set up than four articulated wheels. Contact grip reads the previous surface and is approximate. Gears scale drive force by speed. There is no drivetrain or differential simulation. Entry, exit and resetting are game rules.

[Ejemplo ejecutable / Runnable example](../../src/labs/drive.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
