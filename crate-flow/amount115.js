// Accept Indian and international grouping. Never reinterpret malformed
// separators, negative amounts or a third decimal place as a different value.
function cleanAmount115(value){
  const original=String(value??"");
  const text=original.trim().replace(/^(?:₹|INR|Rs\.?)\s*/i,"");
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{0,2})?$|^\.\d{1,2}$/.test(text))return original;
  return text.replace(/,/g,"");
}
function paise115(value){
  const text=cleanAmount115(value);
  if(!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text))return null;
  const paise=bl(text);
  return Number.isSafeInteger(paise) && paise<=Number.MAX_SAFE_INTEGER/2 ? paise : null;
}

// Only opt into extra columns for Card Crate's own unmodified column layout.
// Older exports used integer paise and a "Shelf" column.
function csvFields115(header, mapping, row, legacy, balance){
  if(mapping.brand!==0 || mapping.code!==1 || mapping.value!==3)return {};
  const currency=/^Balance \(([A-Z]{3})\)$/.exec(header[3])?.[1];
  if(!legacy && (!currency || header.join(",")!==
    "Company,Code,PIN,Balance ("+currency+"),Original ("+currency+"),Spent ("+currency+"),Expires,Category,Status,Note,Added"))return {};
  const original=legacy && /^\d+$/.test(row[4])?Number(row[4]):paise115(row[4]);
  const result={originalValue:Number.isSafeInteger(original)?Math.max(original,balance):balance};
  if(row[8]==="used"||row[8]==="archived")result.status=row[8];
  if(/^\d{4}-\d{2}-\d{2}$/.test(row[10]))result.addedAt=row[10];
  return result;
}
