<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# La prueba barata con dinero real

Antes de rentar, comprar inventario o contratar, se comprueba que alguien **paga**. Decir «me interesa» no cuenta;
dejar un anticipo sí.

## Según el tipo de negocio
| Tipo | Prueba | Qué cuenta como «pagó» |
|---|---|---|
| `local` | Un día de prueba en un espacio prestado (la cochera de alguien, un mercado, el local de un aliado) | Venta cobrada ese día |
| `servicio` | Tres clientes piloto que pagan (puede ser con descuento, nunca gratis), de una oferta que vieron al menos 30 personas | Servicio cobrado |
| `producto` | Preventa con fecha de entrega escrita | Pedido con pago o anticipo |
| `digital` | Página con pago real, o lista de espera con anticipo reembolsable | Pago o anticipo |

## La línea de éxito
Se escribe **antes** y no se mueve después:
```json
{ "tipo": "preventa", "escrita_el": "2027-01-05",
  "linea_de_exito": { "vieron": 100, "compraron": 8 },
  "costo": 1200, "fecha_fin": "2027-01-12", "resultado": null }
```
- `vieron`: personas distintas que vieron la oferta. `compraron`: las que pagaron.
- `vieron` tiene que ser 30 o más, en la línea y en el resultado: `veredicto.mjs` (plan-de-negocio) no cuenta como
  evidencia una prueba que vieron menos de 30 personas; vuelve al panel y lo avisa (`prueba_chica`). «3 de 10» no
  dice nada; «3 de 30» sí.
- La prueba pasa en el veredicto solo si la tasa observada alcanza la tasa del plan **y** la de esta línea.
- Cómo elegir el número: la tasa de la línea no puede quedar por debajo de la que necesita el plan
  (`tasa_necesaria` de `presupuesto.json`: `ventas_mes_en_plan / (alcance_mes × máx(1, compras_por_cliente_3_meses / 3))`,
  la misma fórmula que usa `veredicto.mjs`; con suscripción, sin recompra). Si el plan pide 4 %, una línea de
  «8 de 100» tiene sentido; «2 de 100» no.
- Si no hay números todavía, se escribe con lo que la persona considera suficiente para seguir, y se dice que es un
  supuesto.

## Cuando ya pasó
```json
"resultado": { "fecha": "2027-01-12", "vieron": 140, "compraron": 16, "fuente": "lo pegó Ana de su cobro" }
```
Se dice literal si pasó o no la línea. Con «16 de 140» contra una línea de «8 de 100»: 11.4 % contra 8 %, pasó.
Luego la calibración del panel (`panel.mjs calibrar`) y, con «sí», la línea en `memoria/aprendizajes.md`.

## Lo que no se hace
- Mover la línea porque «casi».
- Contar «me gusta», comentarios o mensajes como compras.
- Usar las frases del panel simulado para vender en la prueba.
