export function loginPayload(identifier,password){
  const value=String(identifier||'').trim();
  return value.includes('@')?{email:value,senha:password}:{telefone:value,senha:password};
}
