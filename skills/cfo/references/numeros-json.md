<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# `numeros.json` campo por campo

Claves en español, minúsculas, sin acentos. Dinero como número con hasta 2 decimales (el script calcula en centavos
enteros). Fracciones entre 0 y 1 (`0.16`, no `16`). Ejemplo completo: `assets/numeros.ejemplo.json` (un taller de
bicis a domicilio inventado, en MXN).

## Contenido
- [Campos](#campos)
- [Renglones de costo](#renglones-de-costo)
- [Cambios con --si](#cambios-con---si)
- [Qué hace que no pase](#qué-hace-que-no-pase)

## Campos

| Campo | Obligatorio | Qué es |
|---|---|---|
| `moneda`, `region` | sí | `MXN`, `es-MX`; sirven para el formato de dinero |
| `modelo` | sí | `unidad` (vendes piezas o servicios) o `suscripcion` |
| `precios_incluyen_iva` | sí | `true` si el precio que cobras ya trae IVA |
| `iva` | sí | Fracción (`0.16`). Confírmala con tu contador |
| `productos[]` | sí | `nombre`, `precio` (como lo cobras), `mezcla` (parte de las ventas; suman 1), `costos_variables[]` |
| `comision_cobro` | no | `porcentaje` y `fijo` por cobro (terminal, pasarela), con `fuente` y `fecha`. Se aplica sobre el precio cobrado |
| `costos_fijos_mes[]` | sí | Lo que pagas cada mes vendas o no (renta, seguro, publicidad, contador, cuota de préstamo) |
| `sueldo_dueno_mes` | sí | Lo que te pagas. `0` se acepta, pero prende la alerta `sin_sueldo_dueno` |
| `inversion_inicial[]` | sí (puede ir vacía) | Lo que gastas antes de vender |
| `caja_disponible` | sí | Dinero que tienes para arrancar y aguantar |
| `dias_operacion_mes` | sí | Días que trabajas al mes |
| `capacidad_dia` | sí | Cuántas ventas o servicios puedes atender al día |
| `ventas_dia_por_mes[]` | en `unidad` | Ventas por día esperadas, mes a mes; al menos tantos meses como el horizonte (18) |
| `estacionalidad` | no | 12 multiplicadores (enero a diciembre); entonces `mes_inicio` (1 a 12) es obligatorio |
| `compras_por_cliente_3_meses` | no | Cuántas veces compra un cliente en tres meses; afina el tope de adquisición |
| `suscripcion` | en `suscripcion` | Ver [suscripcion.md](suscripcion.md) |

## Renglones de costo

Cada renglón de `costos_variables`, `costos_fijos_mes` e `inversion_inicial`:

```json
{ "concepto": "Refacciones menores", "monto": 56.8, "fuente": "cotizacion", "fecha": "2026-12-10" }
```

`fuente`, de más a menos confiable: `cotizacion` (la trae la persona) · `precio_publico` (con enlace en
`fuentes.md`) · `recibo` (lo pagó y lo pegó) · `estimado` (se marca y cuenta en `parte_estimada`).
`costos_variables[].monto` es por unidad vendida, como lo pagas.

## Cambios con --si

No tocan el archivo; se pueden repetir.

| Cambio | Ejemplo | Qué hace |
|---|---|---|
| Precio | `precio=520`, `precio=-7%`, `precio[Afinación a domicilio]=600` | Todos los productos o uno |
| Ventas | `ventas=-25%` | Escala la rampa (o las altas en suscripción) |
| Costos variables | `costos=+12%` o `costos=+35` | Porcentaje sobre cada renglón, o un monto más por unidad |
| Fijos | `fijos=+10%` o `fijos=+500` | Porcentaje sobre cada renglón (sin tu sueldo), o un monto más al mes |
| Sueldo | `sueldo=15000` | Cambia tu sueldo |
| Capacidad | `capacidad=6` | Cambia lo que atiendes al día |

Los montos van sin separador de miles: `precio=45000`, no `precio=45.000` (en muchos países el punto agrupa miles y
se leería 45). Con separador, el script sale con 2 y te sugiere la forma correcta. El resumen muestra el precio que
usó después del cambio.

## Qué hace que no pase

Salida 1 con un mensaje por cada problema: mezcla que no suma 1 (tolerancia 0.001), montos negativos, `fuente` fuera
de la lista, rampa más corta que el horizonte, falta `sueldo_dueno_mes`, estacionalidad sin `mes_inicio`, IVA escrito
como 16 en vez de 0.16. Salida 2: una opción que el script no conoce o un archivo que no existe.
