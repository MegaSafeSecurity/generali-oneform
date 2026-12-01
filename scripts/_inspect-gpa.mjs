import fs from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
const path = "C:/Users/User/Desktop/FALCON SERVICES BORNEO SDN BHD - GPA.pdf";
const data = new Uint8Array(fs.readFileSync(path));
const doc = await pdfjs.getDocument({data, useSystemFonts:true}).promise;
console.log("PAGES", doc.numPages);
for (let n=1;n<=doc.numPages;n++) {
 const p=await doc.getPage(n); const v=p.getViewport({scale:1});
 const c=await p.getTextContent();
 const text=c.items.map(x=>x.str).filter(Boolean).join(" | ");
 console.log(JSON.stringify({page:n,width:v.width,height:v.height,text:text.slice(0,2200)}));
}
