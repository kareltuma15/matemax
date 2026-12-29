import fs from "node:fs"; import { createElement } from "react"; import { renderToStaticMarkup } from "react-dom/server";
import { examples, examples5 } from "../../src/data/examples"; import * as D from "../../src/components/DiagramView";
const V=[...examples,...examples5] as any[]; const v:any=(D as any).default, K=v?.default??v;
const svg=(id:string,p:string)=>{const im=V.find(x=>x.id===id).image;const z=im.kind==="static"?fs.readFileSync("public"+im.url,"utf8"):renderToStaticMarkup(createElement(K,{diagram:im.diagram}));
 return z.match(/<svg[\s\S]*<\/svg>/)![0].replace(/<title>[\s\S]*?<\/title>/g,"").replace(/\n\s*/g," ").replace(/id="([^"]+)"/g,`id="${p}$1"`).replace(/url\(#([^)]+)\)/g,`url(#${p}$1)`)};
const A="docs/rozehrivacka-test10-2026-12/";const h=fs.readFileSync(A+"sablona.html","utf8").replace("/*OBR*/{}",()=>JSON.stringify({u9:svg("UHL_L3_01","a"),u5:svg("P5_OBS_29","b")}).replace(/<\//g,"<\\/"));
fs.writeFileSync(A+"index.html",h);console.log(h.length);
