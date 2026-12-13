// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// promesas.mjs (skill oferta): cada categoría detecta dos frases y deja pasar dos parecidas inocentes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { revisarTexto, cargarLexico, hayProhibido } from "../skills/oferta/scripts/promesas.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "oferta", "scripts", "promesas.mjs");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const cats = (t) => revisarTexto(t).map((h) => h.categoria);

const CASOS = {
  ingreso_garantizado: { si: ["Ingresos garantizados desde el primer mes", "Recupera tu inversión en 3 meses",
    "Vas a ganar 10,000 al mes con este curso", "Duplica tus ingresos en 30 días", "Resultados garantizados",
    "rentabilidad asegurada del 20%", "Hazte rico sin esfuerzo", "Triplica tus ventas este año", "Vas a ganar mucho dinero",
    "Te garantizamos ingresos desde el primer mes", "Negocio rentable asegurado", "Genera ingresos pasivos mientras duermes",
    "Les garantizo que van a vender más", "Te aseguramos clientes nuevos cada semana"], no: ["Garantía de 30 días en mano de obra",
    "Te garantizamos que tu bici queda lista el mismo día", "Aseguramos tu pedido contra golpes", "Tus ingresos dependen de cuánto vendas", "Ganamos el premio local 2025", "Registra tus ventas cada día"] },
  sin_riesgo: { si: ["Empieza sin riesgo", "Así no puedes perder"], no: ["Hay riesgos y te los explicamos", "Puedes perder el turno si llegas tarde"] },
  testimonio_simulado: { si: ["C017 dijo que le encantó", "«Lo compraría mañana», opinó el panel", "Como respondió C042 en el panel"], no: ["El panel solar incluye instalación", "Bici modelo C3 en oferta", "Vitamina C500 en cápsulas", "Filtro C250 para bici urbana"] },
  urgencia: { si: ["Solo por hoy", "Cupo limitado para enero"], no: ["Abrimos hoy a las 9", "Hay lugares para estacionar la bici"] },
  salud: { si: ["Cura la gastritis", "Clínicamente comprobado"], no: ["Procuramos llegar puntuales", "Curso de cocina saludable"] },
  superlativo: { si: ["El mejor taller de la ciudad", "Somos el número 1"], no: ["Mejoramos cada mes", "Un pago único al año"] },
};

test("promesas: el léxico tiene 6 categorías con 8 a 14 expresiones cada una", () => {
  const lx = cargarLexico();
  assert.equal(lx.length, 6);
  for (const c of lx) assert.ok(c.expresiones.length >= 8 && c.expresiones.length <= 14, c.id);
});

for (const [cat, { si, no }] of Object.entries(CASOS)) {
  test(`promesas: ${cat} detecta lo suyo y deja pasar lo inocente`, () => {
    for (const t of si) assert.ok(cats(t).includes(cat), `no detectó «${t}»`);
    for (const t of no) assert.ok(!cats(t).includes(cat), `marcó de más «${t}»`);
  });
}

test("promesas: «sin riesgo de fugas» se marca (la persona decide) y «garantía de 30 días» no", () => {
  assert.ok(cats("Instalación sin riesgo de fugas").includes("sin_riesgo"));
  assert.deepEqual(cats("Garantía de 30 días"), []);
});

test("promesas: acentos y mayúsculas no cambian el resultado", () => {
  assert.deepEqual(cats("CLÍNICAMENTE COMPROBADO"), cats("clinicamente comprobado"));
  assert.deepEqual(cats("Dinero Fácil"), ["ingreso_garantizado"]);
});

test("promesas: salida 1 solo con prohibido; reporta archivo:línea", () => {
  assert.equal(hayProhibido(revisarTexto("El mejor de la ciudad")), false);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prom-"));
  const f = path.join(dir, "texto.md");
  fs.writeFileSync(f, "Hola\nSolo por hoy\n");
  assert.equal(correr([f]).status, 0);
  fs.writeFileSync(f, "Hola\nGanancias aseguradas\n");
  const r = correr([f]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /texto\.md:2/);
  assert.equal(correr(["--texto", "sin riesgo"]).status, 1);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(["--x"]).status, 2);
  assert.equal(correr(["--help"]).status, 0);
});

test("promesas: rentabilidad o utilidades con porcentaje y «vas a facturar el doble» son prohibidas; un margen a secas no", () => {
  for (const t of ["Rentabilidad del 30 % anual", "Utilidades de 50 % aseguradas", "Con esto vas a facturar el doble"]) {
    assert.ok(revisarTexto(t).some((h) => h.gravedad === "prohibido" && h.categoria === "ingreso_garantizado"), t);
  }
  for (const t of ["Margen en plan: 36 %", "La rentabilidad depende de cuánto vendas"]) assert.equal(revisarTexto(t).length, 0, t);
});
