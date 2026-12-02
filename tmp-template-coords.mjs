import fs from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
const targets=[
['templates/Biz-PA-Proposal-12-2025.pdf',[3,7]],
['templates/PI-Security-Guards-02-2025.pdf',[5,6]],
['templates/Public-Liability-02-2025.pdf',[3,4]]
];
for(const [file,pages] of targets){
 const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(file)),useSystemFonts:true}).promise;
 for(const n of pages){const p=await doc.getPage(n);const t=await p.getTextContent();console.log('\n'+file+' PAGE '+n+' '+JSON.stringify(p.getViewport({scale:1}).viewBox));for(const i of t.items){const s=i.str.trim();if(s)console.log(JSON.stringify({s,x:Math.round(i.transform[4]*10)/10,y:Math.round(i.transform[5]*10)/10,w:Math.round(i.width*10)/10,h:Math.round(i.height*10)/10}));}}
}
