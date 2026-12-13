<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Frenos del comprador

Un freno es lo que el comprador piensa justo antes de no comprar. Se escribe **en su voz**, corto y concreto:
«¿y si me cobran de más al final?», no «desconfianza en la transparencia de precios».

## Los cinco momentos

| Momento | Qué se pregunta el comprador | Motivos del panel que suelen caer aquí |
|---|---|---|
| Enterarse | ¿Esto es para mí? ¿Qué es exactamente? | `no_entendi`, `no_lo_necesito` |
| Creer | ¿Funciona? ¿Quién es esta gente? | `no_les_creo` |
| Decidir | ¿Vale lo que cuesta? ¿Por qué ahora? | `muy_caro`, `ahora_no`, `ya_tengo_como` |
| Recibir | ¿Cuánto lío es? ¿Y si sale mal? | `mucho_lio`, `no_les_creo` |
| Usar | ¿Me va a servir de verdad? ¿Vuelvo? | `no_lo_necesito`, `otro` |

## Formato de `frenos.md`

```markdown
| # | Momento | Freno (en su voz) | Motivo | Menciones | Fuente |
|---|---|---|---|---|---|
| 1 | creer | «¿Y si me la dejan peor de lo que estaba?» | no_les_creo | 7 | panel 2026-12-14 (simulado) |
| 2 | decidir | «Por ese dinero mejor la llevo con el de la esquina.» | muy_caro | 9 | panel 2026-12-14 (simulado) |
| 3 | recibir | «No sé si voy a estar en la oficina a esa hora.» | mucho_lio | — | supuesto |
```

De 12 a 20 frenos. Menos de 12 suele dejar fuera un momento entero; más de 20 ya repite.

## Qué respuesta le toca a cada freno

| Tipo de respuesta | Cuándo | Ejemplo |
|---|---|---|
| Cambiar el producto o el proceso | El freno es real y se puede quitar de raíz | Agendar en ventanas de 30 minutos |
| Prueba | El freno es de «creer» | Fotos de antes y después con fecha, reporte por escrito |
| Aclaración en el texto | El freno sale de algo que no se dijo | «Las refacciones mayores se cotizan antes de cambiarlas» |
| Extra | El freno pide algo más y cuesta poco por venta | Revisión gratis a los 30 días |
| Garantía | El freno es miedo a perder el dinero | Si algo falla en 7 días, se arregla sin costo |

**Alivio** (0 a 3): 0 no lo toca · 1 lo suaviza un poco · 2 lo quita para la mayoría · 3 lo elimina. Un extra con
alivio 1 o menos sobra: cuesta en cada venta y casi no ayuda.

Un freno de precio (`muy_caro`) se ataca primero subiendo lo que se percibe (resultado más claro, menos lío, prueba)
y solo después con el precio, en la skill `precios`.
