// Reads an amount the way people type it: 1234.50, 1 234,50, 1.234,50 or 1234 kr. Returns whole øre, or null.
export function parseAmount(value){
  if(typeof value!=='string')return null;
  let s=value.trim().replace(/^kr\.?\s*|\s*(?:kr\.?|,-)$/gi,'').replace(/\s+/g,' ');
  if(/^\d{1,3}( \d{3})+([.,]\d{1,2})?$/.test(s))s=s.replaceAll(' ','');
  else if(/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s))s=s.replaceAll('.','');
  else if(/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s))s=s.replaceAll(',','');
  const match=/^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(s);
  return match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):null;
}
