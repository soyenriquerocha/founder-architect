<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Cómo leer el resumen del panel

Todo número de `resumen.md` sale de `resumen.json`. Nada se redondea a favor.

## Orden de `resumen.md`

1. **Titular.** «Compran 18 de 56, 32 %; entre 21 % y 45 %. Simulado.» El rango es el intervalo de confianza al 95 %
   (intervalo de Wilson: dónde podría estar la tasa si repitieras el panel; con pocos compradores es ancho).
   - Con alerta `complacencia`: «Este panel salió complaciente: X de Y controles compraron al triple. No uses la tasa.»
   - Con alerta `panel_incompleto`: «Faltaron N de M respuestas: este panel no sirve como evidencia.»
2. **Tibios.** Cuántos dijeron «lo pensaría». Cuentan como «no»: un «tal vez» simulado casi nunca termina en pago.
3. **Control.** Cuántos de los perfiles de control compraron al triple. Si fueron 0 o 1, el panel distingue precios.
4. **Grupos que más se separan.** Los dos segmentos (o niveles de sensibilidad, intensidad o alternativa) con la
   tasa más distinta. Solo si ninguno está marcado `muestra_chica` (menos de 10).
5. **Por qué no.** Los 3 motivos más repetidos, cada uno con una frase textual y su código (`C017`).
6. **Qué les haría cambiar.** Lo que dijeron en `cambiaria_si`, agrupado por motivo.
7. **Qué arreglar y con qué skill.**
   | Si domina… | Siguiente paso |
   |---|---|
   | `muy_caro` | `precios` (rango aceptable) y luego `oferta` |
   | `no_les_creo` | `oferta` (prueba, garantía costeada) |
   | `no_entendi` | reescribir `oferta.md` y repetir con `--rapido` |
   | `mucho_lio` | `oferta` y `operaciones` (menos pasos) |
   | `ya_tengo_como` / `no_lo_necesito` | `junta` y `competencia`: quizá el público no es este |
   | `ahora_no` | `lanzamiento`: momento y prueba barata |
8. **Párrafo de advertencia** (siempre, con tus palabras): esto es simulado; los modelos tienden a ser amables y la
   tasa es un techo, no un pronóstico; ninguna frase del panel es un testimonio ni va en textos para clientes; lo que
   decide es una prueba con personas reales y dinero real (`lanzamiento`).

## Calibración

Si `memoria/aprendizajes.md` tiene líneas de calibración (ventas reales contra un panel anterior), el resumen trae
`factor_calibracion` (la mediana) y `tasa_calibrada` = tasa × factor. Se muestra junto a la tasa, nunca en su lugar:
«32 % simulado; con lo que tu panel exageró la vez pasada, algo como 10 %».

## Comparación con el mismo panel

`comparacion.json` cuenta cuántos pasaron de «no» a «sí» y al revés, con los mismos perfiles. Con p ≤ 0.10 dice
«mejoró» o «empeoró»; si no, «no se distingue del ruido». Un cambio de 2 o 3 personas casi nunca es señal.
