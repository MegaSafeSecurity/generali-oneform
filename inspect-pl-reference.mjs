import fs from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
const files = ["FALCON_SERVICES_BORNEO_PL_REFERENCE.pdf","templates/Public-Liability-02-2025.pdf"];
for (const file of files) {
 const doc = await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(file)),useSystemFonts:true}).promise;
 console.log("\\nFILE",file,"PAGES",doc.numPages);
 for(let n=1;n<=doc.numPages;n++){
  const page=await doc.getPage(n), vp=page.getViewport({scale:1}), text=await page.getTextContent();
  console.log("PAGE",n,"WIDTH",vp.width.toFixed(2),"HEIGHT",vp.height.toFixed(2));
  for(const item of text.items){
   if(!item.str || !/agent|broker|signature|cop|stamp|name|ic number|date|to be completed/i.test(item.str)) continue;
   console.log(JSON.stringify(item.str),"x",item.transform[4].toFixed(2),"y",item.transform[5].toFixed(2),"w",item.width.toFixed(2),"h",item.height.toFixed(2));
  }
 }
}
