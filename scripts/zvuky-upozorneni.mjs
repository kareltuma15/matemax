/**
 * Zvuky upozornění pro Karla (schváleno 2. 1. 2027), stejné tóny jako v návrhu docs/upozorneni-2027-01.
 * Spočítá WAV a přes ffmpeg z tools/hexik-video uloží public/zvuky/*.mp3 (Telegram bere MP3 do 5 s a 300 KB).
 */
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

// tón: [frekvence, začátek, délka, hlasitost, barva]
const ZVUKY = {
  platba: [[988, 0, .09, .5, 1], [1319, .085, .75, .55, 1]],
  "novy-zak": [[523, 0, .35, .5, 0], [659, .12, .35, .5, 0], [784, .24, .8, .55, 0]],
  trenink: [[392, 0, .13, .5, 0], [587, .1, .3, .35, 0]],
  "online-test": [[880, 0, .3, .4, 0], [880, .16, .3, .4, 0], [1175, .32, .8, .45, 0]],
  pozor: [[330, 0, .3, .6, 1], [233, .2, .75, .6, 1]],
};
const F = 44100, FFMPEG = "tools/hexik-video/node_modules/ffmpeg-static/ffmpeg.exe";
fs.mkdirSync("public/zvuky", { recursive: true });
for (const [nazev, tony] of Object.entries(ZVUKY)) {
  const delka = Math.max(...tony.map((t) => t[1] + t[2])) + .15, x = new Float64Array(Math.ceil(delka * F));
  for (const [f, od, d, v, barva] of tony) for (const [nas, g] of barva ? [[1, 1], [2, .45], [3, .22]] : [[1, 1], [2, .28], [4, .07]]) {
    const vrchol = v * g * .5;
    for (let i = 0; i < d * F; i++) {
      const t = i / F, hl = t < .008 ? .0001 * (vrchol / .0001) ** (t / .008) : vrchol * (.0001 / vrchol) ** ((t - .008) / (d - .008));
      x[Math.floor(od * F) + i] += Math.sin(2 * Math.PI * f * nas * t) * hl;
    }
  }
  const spicka = x.reduce((a, b) => Math.max(a, Math.abs(b)), 0), b = Buffer.alloc(44 + x.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(F, 24); b.writeUInt32LE(F * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(v / spicka * .85 * 32767), 44 + i * 2));
  const wav = path.join(os.tmpdir(), `mm-${nazev}.wav`), mp3 = `public/zvuky/${nazev}.mp3`;
  fs.writeFileSync(wav, b);
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", wav, "-b:a", "128k", mp3]);
  fs.rmSync(wav);
  console.log(nazev, `${delka.toFixed(2)} s`, `${Math.round(fs.statSync(mp3).size / 1024)} KB`);
}
