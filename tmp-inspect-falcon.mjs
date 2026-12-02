import fs from 'node:fs';
import path from 'node:path';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
const files=['FALCON SERVICES BORNEO SDN BHD - GPA.pdf','FALCON SERVICES BORNEO SDN BHD - PI.pdf','FALCON SERVICES BORNEO SDN BHD - PL.pdf'];
for(const file of files){
 const data=new Uint8Array(fs.readFileSync(file));
 const doc=await pdfjs.getDocument({data, useSystemFonts:true}).promise;
 let all=[];
 for(let i=1;i<=doc.numPages;i++){
  const page=await doc.getPage(i);
  const tc=await page.getTextContent();
  all.push('--- PAGE '+i+' ---\n'+tc.items.map(x=>x.str).join(' | '));
 }
 fs.writeFileSync('tmp-'+path.basename(file,'.pdf')+'-text.txt',all.join('\n'));
 console.log(file,doc.numPages);
}
