# 🔒 Proteger la física de nosotros mismos

**Para:** alguien de 2º meticuloso · **Duración aproximada:** un par de semanas · *Ficha T2-05*

La física va a ir mejorando durante meses, y cada mejora puede romper algo sin que nadie se dé cuenta: un día el retroceso deja de funcionar y lo descubrimos tres semanas después. Tu reto es construir la **red de seguridad**: un conjunto de tiros de referencia que se comprueban solos cada vez que alguien cambia algo.

**Lo que hay que conseguir:**
- Una colección de al menos veinte tiros de referencia guardados con su resultado aprobado: choque de frente, choque cortado, banda, esquina, tronera, retroceso, efecto lateral, saque, bolas pegadas, bola en la boca…
- Que si alguien cambia la física y uno de esos resultados cambia, el sistema avise. Si el cambio era a propósito, se actualiza la referencia de forma consciente.
- Comprobar que el mismo tiro da lo mismo aunque el juego vaya a 30, 60 o 144 imágenes por segundo, y que la misma partida con la misma semilla se repite exactamente.
- Medir si Chrome, Firefox y Safari dan exactamente lo mismo o no. No hace falta arreglarlo; queremos saberlo.
- Medir cuánto tarda en calcularse un tiro, porque la CPU necesita simular muchos y rápido.

**Sabrás que está bien cuando…** alguien rompa la física sin querer y el sistema le avise antes de que llegue al resto del equipo.

**Por qué importa:** gracias a esto, la CPU, la cámara lenta y las repeticiones pueden fiarse de que un tiro siempre da el mismo resultado.
