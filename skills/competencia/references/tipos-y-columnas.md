<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Tipos y columnas de `competidores.csv`

## Los 4 tipos

| tipo | Quién es |
|---|---|
| `mismo_producto` | Vende lo mismo al mismo cliente |
| `otra_forma` | Resuelve el mismo problema de otro modo |
| `por_su_cuenta` | El cliente lo resuelve solo, o no hace nada (siempre hay al menos una fila) |
| `podria_entrar` | Un grande, un proveedor o un cliente que mañana podría venderlo |

## Las 12 columnas (en este orden, encabezado exacto)

| Columna | Qué va |
|---|---|
| `nombre` | Cómo se llama (o una descripción si es `por_su_cuenta`) |
| `tipo` | Uno de los 4 de arriba |
| `donde_vende` | Local, a domicilio, en línea, zona |
| `que_vende` | Lo que ofrece, en pocas palabras |
| `precio` | Número, sin moneda ni separador de miles (`45000`, `1200.50`); vacío si no se sabe. `45.000` o `1,200` no pasan por ambiguos |
| `unidad_precio` | Por servicio, por mes, por kilo… (obligatoria si hay precio) |
| `para_quien` | A quién le habla |
| `lo_que_promete` | Su promesa principal, como la dice él |
| `queja_repetida` | La queja que más se repite en lo que pegaste, o vacío |
| `fuente` | `lo_pego_la_persona`, `pagina_propia`, `conector` o `estimado` |
| `enlace` | Su página o el enlace del lugar (nunca contenido de mapas) |
| `fecha_dato` | AAAA-MM-DD en que se vio el dato |

## Ejemplo inventado (taller de bicis a domicilio)

```csv
nombre,tipo,donde_vende,que_vende,precio,unidad_precio,para_quien,lo_que_promete,queja_repetida,fuente,enlace,fecha_dato
Taller de la colonia,mismo_producto,local,afinación,350,servicio,vecinos,barato,tardan 3 días,lo_pego_la_persona,,2026-12-10
Bici exprés,mismo_producto,a domicilio,afinación,650,servicio,oficinistas,vamos a tu casa,llegan tarde,pagina_propia,https://ejemplo.com/precios,2026-12-10
Tienda deportiva,otra_forma,tienda,servicio de taller,500,servicio,todos,garantía de tienda,citas lejanas,pagina_propia,https://ejemplo.com/taller,2026-12-10
"Tutoriales en video",por_su_cuenta,en línea,"lo arregla él mismo",,,"quien tiene tiempo","gratis",,estimado,,2026-12-10
```

## Qué revisa el script

- Encabezado exacto, `tipo` válido, `precio` vacío o número ≥ 0, `fuente` válida, `fecha_dato` en AAAA-MM-DD.
- Al menos 3 filas entre `mismo_producto` y `otra_forma`, y al menos una `por_su_cuenta`.
- Aviso `dato_viejo` si el dato tiene más de 180 días.
- Estadísticas solo dentro de la misma `unidad_precio`, y solo con 3 precios o más.
