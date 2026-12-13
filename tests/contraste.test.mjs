// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// contraste.mjs (skill marca): razón de contraste de WCAG 2 y umbrales AA.
// Cifras de control calculadas a mano con la fórmula pública: negro/blanco = 21; mismo color = 1;
// #767676 sobre blanco ≈ 4.54 (pasa texto); #777777 sobre blanco ≈ 4.48 (no pasa).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { razon, medirPar, hexARgb, revisar } from "../skills/marca/scripts/contraste.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "marca", "scripts", "contraste.mjs");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });

test("contraste: negro sobre blanco da 21 y un color contra sí mismo da 1", () => {
  assert.equal(Math.round(razon("#000000", "#FFFFFF") * 100) / 100, 21);
  assert.equal(razon("#C75F0E", "#C75F0E"), 1);
});

test("contraste: #767676 pasa texto sobre blanco y #777777 no", () => {
  const a = medirPar({ texto: "#767676", fondo: "#FFFFFF" });
  assert.ok(Math.abs(a.razon - 4.54) < 0.01, `razón ${a.razon}`);
  assert.equal(a.pasa_texto, true);
  const b = medirPar({ texto: "#777777", fondo: "#FFFFFF" });
  assert.ok(Math.abs(b.razon - 4.48) < 0.01, `razón ${b.razon}`);
  assert.equal(b.pasa_texto, false);
  assert.equal(b.pasa_texto_grande, true);
});

test("contraste: #abc se expande a #aabbcc", () => {
  assert.deepEqual(hexARgb("#abc"), hexARgb("#aabbcc"));
  assert.equal(medirPar({ texto: "#abc", fondo: "#000" }).texto, "#AABBCC");
});

test("contraste: un par grande solo necesita 3 y uno decorativo no hace fallar", () => {
  const r = revisar([
    { texto: "#777777", fondo: "#FFFFFF", uso: "grande" },
    { texto: "#EEEEEE", fondo: "#FFFFFF", uso: "decorativo" },
  ]);
  assert.equal(r.pasa_todo, true);
});

test("contraste (CLI): sale 0 si todo pasa, 1 si un texto no llega, 2 con hex inválido", () => {
  assert.equal(correr(["--pares", "#1A1A1A:#FFFFFF"]).status, 0);
  assert.equal(correr(["--pares", "#777777:#FFFFFF"]).status, 1);
  const malo = correr(["--pares", "#12:#FFFFFF"]);
  assert.equal(malo.status, 2);
  assert.match(malo.stderr, /no es un color hex válido/);
});

test("contraste (CLI): --paleta y --salida escriben contraste.json", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "contraste-"));
  const paleta = path.join(dir, "paleta.json");
  fs.writeFileSync(paleta, JSON.stringify({ pares: [{ nombre: "botón", texto: "#FFFFFF", fondo: "#1A1A1A" }] }));
  const salida = path.join(dir, "contraste.json");
  const r = correr(["--paleta", paleta, "--salida", salida, "--json"]);
  assert.equal(r.status, 0);
  const datos = JSON.parse(fs.readFileSync(salida, "utf8"));
  assert.equal(datos.pares[0].nombre, "botón");
  assert.equal(JSON.parse(r.stdout).pasa_todo, true);
});
