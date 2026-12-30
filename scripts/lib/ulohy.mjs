// Skládání úloh v testových formátech. Pravdivost a výsledky dostává spočítané, hlídá rozumný tvar a zapisuje chyby.
const PISM = "ABCDEF";
export const cislo = (x) => { const r = Math.round(x * 1e6) / 1e6, [i, d] = String(Math.abs(r)).split("."); return (r < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (d ? "," + d : ""); };
export function sada(tema, extra = {}) {
  const out = []; let chyb = 0;
  const zle = (id, co) => { chyb++; console.log("CHYBA", id, co); };
  const cas = { 1: 90, 2: 150, 3: 210 };
  const dej = (id, o, podtema, x, kroky) => {
    if (o === undefined || !kroky?.length) zle(id, "chybí obtížnost nebo postup");
    for (const k of kroky) {
      if (/undefined|NaN/.test(k)) zle(id, k);
      // každá rovnost „výraz = číslo“ v postupu se přepočítá
      for (const m of k.matchAll(/((?:\d[\d ]*(?:,\d+)?)(?: [+−·:] \d[\d ]*(?:,\d+)?)+) = (−?\d[\d ]*(?:,\d+)?)(?![\d/])/g)) {
        const n = (s) => s.replace(/(\d) (?=\d)/g, "$1").replace(/,/g, ".").replace(/−/g, "-").replace(/·/g, "*").replace(/:/g, "/");
        const v = Function(`return ${n(m[1])}`)(); if (Math.abs(v - Number(n(m[2]))) > 1e-6) zle(id, `v postupu ${m[0]} (je ${v})`);
      }
    }
    out.push({ id, ...extra, tema, podtema, obtiznost: o, ...(x.testove ? { dovednost: "testove" } : x.dovednost ? { dovednost: x.dovednost } : {}), ...(x.image ? { image: x.image } : {}), ...x.telo, reseni_kroky: kroky, cas_sekund: cas[o], sm2_interval: 1 });
  };
  return {
    out, zle,
    /** Tři tvrzení [text, pravda]; pravda se zadává výpočtem. */
    tv(id, o, podtema, zadani, tvrzeni, kroky, x = {}) {
      if (tvrzeni.some(([, p]) => typeof p !== "boolean")) zle(id, "pravda není ano/ne");
      if (new Set(tvrzeni.map(([, p]) => p)).size < 2) zle(id, "všechna tvrzení stejně");
      kroky.forEach((k, i) => { if (/tvrzení (ne)?platí/.test(k) && /neplatí\.$/.test(k) === tvrzeni[i][1]) zle(id, "postup tvrdí opak u " + (i + 1)); });
      dej(id, o, podtema, { ...x, telo: { zadani, tvrzeni: tvrzeni.map(([text, pravda]) => ({ text, pravda })), odpoved: tvrzeni.map(([, p]) => (p ? "A" : "N")).join(" ; ") } }, kroky);
    },
    /** Podúlohy [otázka, výsledek, jednotka?, výsledek pro kontrolu textu postupu]. */
    pu(id, o, podtema, zadani, casti, kroky, x = {}) {
      const c = casti.map(([otazka, v, jednotka]) => { if (typeof v === "number" && !Number.isFinite(v)) zle(id, "výsledek"); return { otazka, odpoved: typeof v === "number" ? cislo(v) : v, ...(jednotka ? { jednotka } : {}) }; });
      const text = kroky.join(" "); for (const q of c) if (!text.includes(q.odpoved)) zle(id, "postup neobsahuje výsledek " + q.odpoved);
      dej(id, o, podtema, { ...x, telo: { zadani, podulohy: c, odpoved: c.map((q) => q.odpoved).join(" ; ") } }, kroky);
    },
    /** Přiřazování: nabidka 6 textů, polozky [text, správný text]. */
    af(id, o, podtema, zadani, nabidka, polozky, kroky, x = {}) {
      const p = polozky.map(([text, s]) => { const k = nabidka.indexOf(s); if (k < 0) zle(id, "v nabídce není " + s); return { text, spravna: k }; });
      if (new Set(nabidka).size !== 6 || new Set(p.map((q) => q.spravna)).size !== p.length) zle(id, "nabídka");
      dej(id, o, podtema, { ...x, telo: { zadani, prirazeni: { nabidka, polozky: p }, odpoved: p.map((q, i) => `${i + 1}–${PISM[q.spravna]}`).join(" ; ") } }, kroky.map((k, i) => `${k} (${PISM[p[i].spravna]})`));
    },
    /** Výběr A–E. */
    ae(id, o, podtema, zadani, spravne, spatne, kroky, x = {}) {
      const poz = [...id].reduce((s, c) => s + c.charCodeAt(0), 0) % (spatne.length + 1), m = [...spatne]; m.splice(poz, 0, spravne);
      if (new Set(m).size !== m.length) zle(id, "možnosti se opakují");
      dej(id, o, podtema, { ...x, telo: { zadani, moznosti: m, spravna: poz, odpoved: spravne } }, [...kroky.slice(0, -1), `${kroky.at(-1)} Správně je ${PISM[poz]}).`]);
    },
    /** Jeden psaný výsledek. */
    jedna(id, o, podtema, zadani, v, kroky, x = {}) {
      const odpoved = typeof v === "number" ? cislo(v) : v; if (!kroky.join(" ").includes(odpoved)) zle(id, "postup neobsahuje výsledek");
      dej(id, o, podtema, { ...x, telo: { zadani, odpoved } }, kroky);
    },
    async hotovo(soubor) {
      if (new Set(out.map((e) => e.id)).size !== out.length) zle("", "id se opakuje");
      if (chyb) { console.log(chyb, "chyb, nic nezapisuji"); process.exit(1); }
      console.log(out.length, "úloh v pořádku");
      if (process.argv[2] === "zapis") { const { pridej } = await import("./pridej-ulohy.mjs"); pridej(soubor, out); }
    },
  };
}
