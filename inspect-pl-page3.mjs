import fs from "node:fs"; import * as p from "pdfjs-dist/legacy/build/pdf.mjs";
const d=await p.getDocument({data:new Uint8Array(fs.readFileSync("templates/Public-Liability-02-2025.pdf"))}).promise;
for(let n=1;n<=d.numPages;n++){const page=await d.getPage(n);if(n!==3)continue;const t=await page.getTextContent();for(const x of t.items){if(x.str?.trim())console.log(JSON.stringify(x.str),"x",x.transform[4].toFixed(1),"y",x.transform[5].toFixed(1),"w",x.width.toFixed(1));}}
