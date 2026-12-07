import fs from "node:fs";
for(const f of ["app.js","supabase/functions/customer-portal/index.ts"]){const s=fs.readFileSync(f,"utf8");console.log("\\nFILE",f);
const keys=f==="app.js"?["const processAndUploadImage","const uploadCustomerFile","staff_documents","const renderApplications","applicationDocuments"]:["action === \"upload\"","staff_documents","customer_upload","document_type","upload"];
for(const key of keys){let i=s.indexOf(key);if(i>=0)console.log("\\nKEY",key,"AT",i,"\\n",s.slice(Math.max(0,i-900),Math.min(s.length,i+4000)));}}
for(const f of fs.readdirSync("supabase/migrations")){const s=fs.readFileSync("supabase/migrations/"+f,"utf8");if(/application_documents|document_type/.test(s))console.log("\\nMIGRATION",f,s.match(/.{0,160}(application_documents|document_type).{0,300}/gs)?.slice(0,10).join("\\n"));}
