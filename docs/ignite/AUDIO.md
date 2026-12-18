# Audio

ES · Crea AudioMixer tras un gesto y espera unlock(). Llama a tone(hz,duración,volumen,pan,bus). La voz se rechaza al llegar al límite. El control de sonido inicia el contexto. Al desmontar llama a dispose o registra el mezclador con stage.own.

EN · Connect gain changes to master, effects or music. Notes use an attack and exponential release. The city adds a low ambient tone. This is stereo panning. A spatial listener, convolution and full music playback remain outside this mixer.

[Ejemplo ejecutable / Runnable example](../../src/labs/lab.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
