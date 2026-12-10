import fs from 'node:fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
for (const file of ['templates/PI-Security-Guards-02-2025.pdf','C:/Users/User/Downloads/completed_form_GO-FD97D7A70E-render15-1b6000a9-a4a3-499a-a71d-91e658d0f26d.pdf','C:/Users/User/Downloads/completed_form_GO-FD97D7A70EPI-render16-corrected.pdf']) {
 const doc=await pdfjsLib.getDocument({data:new Uint8Array(fs.readFileSync(file))}).promise;
 console.log('FILE',file,'PAGES',doc.numPages);
 for(let n=1;n<=Math.min(doc.numPages,4);n++){
  const page=await doc.getPage(n); const tc=await page.getTextContent();
  console.log('PAGE',n,'SIZE',page.view.join(','));
  for(const it of tc.items){if(it.str?.trim()){const [a,b,c,d,x,y]=it.transform;if(y>40 && y<820) console.log(JSON.stringify({x:+x.toFixed(1),y:+y.toFixed(1),w:+it.width.toFixed(1),t:it.str}));}}
 }
}