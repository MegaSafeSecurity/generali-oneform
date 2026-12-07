import fs from "node:fs";
const src=fs.readFileSync("supabase/functions/application-finalize/index.ts","utf8");
for (const key of ['if (formType === "PL")','if (formType === "GPA")']) {
 const i=src.indexOf(key); console.log("\\nSECTION",key,"INDEX",i); console.log(src.slice(i,i+11000));
}
const pdfjs=await import("pdfjs-dist/legacy/build/pdf.mjs");
for(const file of ["FALCON_SERVICES_BORNEO_PL_REFERENCE.pdf","templates/Public-Liability-02-2025.pdf"]){
 const d=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(file))}).promise;
 console.log("\\nIMAGEOPS",file);
 for(let n=1;n<=d.numPages;n++){const p=await d.getPage(n),ops=await p.getOperatorList();let imgs=[];for(let i=0;i<ops.fnArray.length;i++){if([pdfjs.OPS.paintImageXObject,pdfjs.OPS.paintJpegXObject,pdfjs.OPS.paintInlineImageXObject].includes(ops.fnArray[i]))imgs.push({fn:ops.fnArray[i],args:ops.argsArray[i]?.slice?.(0,4)});}console.log(n,imgs);}
}
