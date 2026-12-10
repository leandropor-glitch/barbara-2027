/** Untrusted browser observation only: never authorization, balance or billing. */
export function usageObservation(raw, previous = null) {
 const names=['promptTokenCount','responseTokenCount','totalTokenCount'];
 const current={};for(const key of names){if(!Number.isSafeInteger(raw?.[key])||raw[key]<0)return null;current[key]=raw[key]}
 if(previous&&names.some(k=>current[k]<previous[k]))return null;
 return {source:'client',authoritative:false,cumulative:current,delta:Object.fromEntries(names.map(k=>[k,current[k]-(previous?.[k]||0)]))};
}
