<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Paquete, garantía y límite

## `paquete.json`

```json
{ "nucleo": { "resultado": "Tu bici afinada sin salir de la oficina", "incluye": ["frenos", "cambios", "cadena", "reporte"] },
  "extras": [ { "nombre": "Revisión a los 30 días", "freno": "no_les_creo", "alivio": 2, "costo_por_venta": 35, "fuente": "estimado" } ],
  "garantia": { "tipo": "devolucion", "condicion": "si algo de lo ajustado falla en 7 días, se arregla sin costo",
                "tasa_reclamo": 0.05, "costo_por_reclamo": 580, "fuente_tasa": "estimado" },
  "limite": { "tipo": "cupo", "real": true, "motivo": "solo 5 servicios al día", "fecha_fin": null },
  "nombre": "Afinación sin salir" }
```

- `nucleo.resultado`: lo que cambia para el cliente, dicho sin adjetivos.
- `extras[].freno`: uno de los 8 motivos de «no» del panel (`no_lo_necesito`, `muy_caro`, `no_les_creo`,
  `ya_tengo_como`, `mucho_lio`, `ahora_no`, `no_entendi`, `otro`).
- `garantia` y `limite` pueden ir en `null`.

## Costear una garantía

Costo por venta = **tasa de reclamo × costo de cada reclamo**.

- **Tasa de reclamo**: qué parte de los clientes la pediría. Si no tienes historia, es `estimado` y se dice; mídela con
  tus primeras 20 ventas y corrígela.
- **Costo de cada reclamo**: lo que pierdes cuando alguien la usa. Si devuelves el dinero, es el precio cobrado (no
  recuperas tu tiempo). Si rehaces el trabajo, es tu costo variable más tu tiempo.
- **Tope**: si la garantía se come más de la cuarta parte de lo que deja cada venta (`contribución`), `paquete.mjs`
  no la deja pasar: ya no es una promesa, es el negocio.

Ejemplo: contribución 380; tasa 0.05 × 580 = 29 por venta (7.6 %). Pasa. Con tasa 0.20 serían 116 (30.5 %): no pasa.

## Tipos de garantía (de menos a más cara)

| Tipo | Qué promete | Cuándo sirve |
|---|---|---|
| Rehacer | Se corrige sin costo | Servicios: el freno es «¿y si queda mal?» |
| Devolución parcial | Se regresa una parte | Cuando rehacer no tiene sentido |
| Devolución total | Se regresa todo | Solo con tasa baja medida y margen alto |

La condición se escribe concreta: plazo, qué cubre y qué no. «Satisfacción garantizada» sin condición no va.

## Cuándo un límite es real

Un cupo o una fecha solo van si son verdad y se pueden explicar:
- **Cupo real**: tu capacidad («5 servicios al día»), inventario contado, lugares de un grupo.
- **Fecha real**: una temporada, el fin de un precio de apertura **con fecha escrita**.
- `paquete.mjs` no deja pasar `real: false` ni una fecha sin `fecha_fin`.

## Antes de publicar

Las reglas de garantías y promociones cambian por país. Esta skill no es asesoría legal: revisa las de protección al
consumidor de tu país antes de publicar la garantía.
