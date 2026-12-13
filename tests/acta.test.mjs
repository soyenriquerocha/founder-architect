// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// acta.mjs (skill junta): validación de memos y réplicas, conteo y regla fija de resultado.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { LENTES, resultado } from "../skills/junta/scripts/acta.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "junta", "scripts", "acta.mjs");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });

// Puntos inventados para la prueba: oferta 2,2,1,3,2,0 (dato en friccion) = 10; ventaja todos 2 = 12; experiencia 3×6 = 18.
function memo(lente, postura, puntos, evidencia = () => "supuesto") {
  const criterios = LENTES[lente].map((id, i) => ({ id, puntos: puntos[i], evidencia: evidencia(id, puntos[i]) }));
  const json = { lente, criterios, postura, condiciones: ["probar con 10 clientes"], tendria_que_ser_verdad: ["a", "b", "c"], preguntas: [] };
  return `## Lectura en tres líneas\nTexto.\n\n\`\`\`json\n${JSON.stringify(json, null, 2)}\n\`\`\`\n`;
}
const replica = (lente, postura_final, cambia) =>
  `Réplica corta.\n\n\`\`\`json\n${JSON.stringify({ lente, postura_final, cambia, desacuerdos: ["ventaja: no veo el canal"] })}\n\`\`\`\n`;

function carpeta({ oferta = "adelante_si", ventaja = "adelante", experiencia = "adelante" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "junta-"));
  fs.writeFileSync(path.join(dir, "lente-oferta.md"), memo("oferta", oferta, [2, 2, 1, 3, 2, 0], (id, p) => (p === 3 ? "dato" : "supuesto")));
  fs.writeFileSync(path.join(dir, "lente-ventaja.md"), memo("ventaja", ventaja, [2, 2, 2, 2, 2, 2]));
  fs.writeFileSync(path.join(dir, "lente-experiencia.md"), memo("experiencia", experiencia, [3, 3, 3, 3, 3, 3], () => "dato"));
  return dir;
}

test("acta: un trío válido da totales, respaldo, rojos y resultado", () => {
  const dir = carpeta();
  const r = correr(["acta", "--carpeta", dir, "--json"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const acta = JSON.parse(fs.readFileSync(path.join(dir, "acta.json"), "utf8"));
  assert.deepEqual(acta.por_lente.map((l) => l.puntos), [10, 12, 18]);
  assert.equal(acta.total, 40);
  assert.equal(acta.total_max, 54);
  assert.equal(acta.respaldo_total, 7);
  assert.deepEqual(acta.por_lente[0].en_rojo, ["credibilidad", "urgencia"]);
  assert.equal(acta.resultado, "adelante");
});

test("acta: un «supuesto» con 3 puntos no pasa", () => {
  const dir = carpeta();
  fs.writeFileSync(path.join(dir, "lente-ventaja.md"), memo("ventaja", "adelante", [3, 2, 2, 2, 2, 2]));
  assert.equal(correr(["revisar", "--carpeta", dir]).status, 1);
});

test("acta: falta un lente o hay un criterio de otro lente → 1", () => {
  const dir = carpeta();
  fs.rmSync(path.join(dir, "lente-experiencia.md"));
  assert.equal(correr(["revisar", "--carpeta", dir]).status, 1);
  const dir2 = carpeta();
  fs.writeFileSync(path.join(dir2, "lente-ventaja.md"), memo("ventaja", "adelante", [2, 2, 2, 2, 2, 2]).replace('"canal"', '"dolor"'));
  assert.equal(correr(["revisar", "--carpeta", dir2]).status, 1);
});

test("acta: regla de resultado", () => {
  assert.equal(resultado(["asi_no", "asi_no", "adelante"]), "asi_no");
  assert.equal(resultado(["adelante", "adelante", "adelante_si"]), "adelante");
  assert.equal(resultado(["adelante", "adelante_si", "asi_no"]), "adelante_si");
  assert.equal(resultado(["adelante", "adelante", "asi_no"]), "adelante_si");
});

test("acta: la réplica cambia la postura final", () => {
  const dir = carpeta();
  fs.writeFileSync(path.join(dir, "lente-oferta-replica.md"), replica("oferta", "asi_no", true));
  fs.writeFileSync(path.join(dir, "lente-ventaja-replica.md"), replica("ventaja", "asi_no", true));
  fs.writeFileSync(path.join(dir, "lente-experiencia-replica.md"), replica("experiencia", "adelante", false));
  assert.equal(correr(["acta", "--carpeta", dir]).status, 0);
  const acta = JSON.parse(fs.readFileSync(path.join(dir, "acta.json"), "utf8"));
  assert.equal(acta.por_lente[1].postura_inicial, "adelante");
  assert.equal(acta.por_lente[1].postura_final, "asi_no");
  assert.equal(acta.con_replica, true);
  assert.equal(acta.resultado, "asi_no");
});

test("acta: bloque JSON roto → 1; uso malo → 2", () => {
  const dir = carpeta();
  fs.writeFileSync(path.join(dir, "lente-oferta.md"), "memo\n```json\n{ roto \n```\n");
  assert.equal(correr(["revisar", "--carpeta", dir]).status, 1);
  assert.equal(correr(["revisar"]).status, 2);
  assert.equal(correr(["--x"]).status, 2);
  assert.equal(correr(["--help"]).status, 0);
});
