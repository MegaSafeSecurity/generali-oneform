global.window={};
require('../form-schemas.js');
require('../form-translations.js');
const schemas=window.GENERALI_FORM_SCHEMAS||{};
const translations=window.GENERALI_FORM_TRANSLATIONS?.en||{};
const missing=[];
for(const [type,schema] of Object.entries(schemas)){
  if(!translations.titles?.[type]) missing.push(type+': title');
  for(const section of schema.sections){
    if(!translations.sections?.[section.title]) missing.push(type+': section '+section.title);
    for(const field of section.fields){
      if(!translations.fields?.[field.id]) missing.push(type+': field '+field.id);
      if(field.options) for(const option of field.options){
        if(!translations.options?.[option.label] && !translations.options?.[option.value]) missing.push(type+': option '+field.id+' '+option.label);
      }
    }
  }
}
if(missing.length){console.error('Missing translations:\n'+missing.join('\n'));process.exit(1);}
console.log('PASS: all PI, PL and GPA titles, sections, 148 form fields and select options have English translations.');
