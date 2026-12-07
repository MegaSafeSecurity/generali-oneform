import fs from "node:fs";
for(const f of ["app.js","index.html","supabase/functions/application-finalize/index.ts"]){const s=fs.readFileSync(f,"utf8");console.log("\\nFILE",f);
for(const key of ["processAndUploadImage","uploadCustomerFile","signaturePreview","company_stamp","agentVerificationName","document_type","\.in(\"document_type\""]){let i=s.indexOf(key);if(i>=0)console.log("\\nKEY",key,"AT",i,"\\n",s.slice(Math.max(0,i-1800),Math.min(s.length,i+4200)));}}
