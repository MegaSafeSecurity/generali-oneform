import fs from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
const files=[
'FALCON SERVICES BORNEO SDN BHD - GPA.pdf','FALCON SERVICES BORNEO SDN BHD - PI.pdf','FALCON SERVICES BORNEO SDN BHD - PL.pdf',
'templates/Biz-PA-Proposal-12-2025.pdf','templates/PI-Security-Guards-02-2025.pdf','templates/Public-Liability-02-2025.pdf'
];
for(const file of files){
 const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(file)),useSystemFonts:true}).promise;
 const pages=[];
 for(let i=1;i<=doc.numPages;i++){
  const page=await doc.getPage(i), vp=page.getViewport({scale:1}), text=await page.getTextContent(), ops=await page.getOperatorList();
  const counts={}; for(const op of ops.fnArray){counts[op]=(counts[op]||0)+1;}
  pages.push({page:i,width:Math.round(vp.width*100)/100,height:Math.round(vp.height*100)/100,textItems:text.items.length,images:(counts[pdfjs.OPS.paintImageXObject]||0)+(counts[pdfjs.OPS.paintJpegXObject]||0),operators:ops.fnArray.length});
 }
 console.log(JSON.stringify({file,pages},null,2));
}
