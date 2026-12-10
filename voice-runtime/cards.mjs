export function brasilDate(time=Date.now()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(time));}
export function validateCards(data,queries,kind,now=Date.now()){
 if(!Array.isArray(queries)||!queries.some(q=>typeof q==='string'&&q.trim()))throw Error('Busca Google não comprovada.');
 if(!['mercado','clima','noticias'].includes(kind)||data?.kind!==kind||!Array.isArray(data.items)||!data.items.length||data.items.length>12)throw Error('Cartões inválidos.');
 const items=data.items.map(item=>{for(const field of ['title','source','date'])if(typeof item[field]!=='string'||!item[field].trim()||item[field].length>500)throw Error('Campo ausente ou inválido.');
 if(!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(item.date))throw Error('Data inválida.');if(kind==='noticias'&&item.date.slice(0,10)>brasilDate(now))throw Error('Notícia com data futura no Brasil.');const t=Date.parse(item.date);if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==item.date.slice(0,10)||t>now+86400000||t<now-7*86400000)throw Error('Data fora da janela atual.');
 if(kind!=='noticias'&&(typeof item.value!=='number'||!Number.isFinite(item.value)||Math.abs(item.value)>1e12||typeof item.unit!=='string'||!item.unit.trim()||(kind==='mercado'&&item.value<=0)))throw Error('Valor ou unidade inválido.');
 if(kind==='clima'&&(typeof item.city!=='string'||!item.city.trim()||item.value < -100||item.value>65))throw Error('Cidade ou temperatura inválida.');
 return {title:item.title.trim(),source:item.source.trim(),date:item.date,...(kind!=='noticias'?{value:item.value,unit:item.unit}:{}),...(kind==='clima'?{city:item.city}:{}),url:'https://www.google.com/search?q='+encodeURIComponent(item.title.trim())};});
 return {kind,items,observedAt:new Date(now).toISOString(),queries:queries.filter(q=>typeof q==='string'&&q.trim())};
}
