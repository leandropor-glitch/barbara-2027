export function fixtureBindings(project,fixtures,choices){
 const devices=[],used=new Set(project.devices.map(d=>d.catalogId));
 for(let i=0;i<fixtures.length;i++){
  const catalogId=choices[i];if(!catalogId)continue;
  const f=fixtures[i],cat=project.catalog.find(c=>c.id===catalogId),room=project.rooms[f.room];
  if(!cat||!room||used.has(catalogId)||cat.kind!==(f.category==='tv'?'media_player':'climate'))throw new Error('Vínculo de aparelho inválido.');
  used.add(catalogId);devices.push({id:crypto.randomUUID(),catalogId,roomId:room.id,position:[...f.position],visual:f.category});
 }
 return devices;
}
export function mountFixtureReview({root,fixtures,getProject,onApply}){
 root.replaceChildren();if(!fixtures.length)return;
 const title=document.createElement('h3');title.textContent='Aparelhos visíveis na planta — revisar';root.append(title);
 const note=document.createElement('p');note.textContent='A IA identificou símbolos na imagem. Escolha o aparelho da sua conta para cada posição. Isso não comprova instalação nem aciona a casa.';root.append(note);
 const form=document.createElement('form'),choices={},snapshot=JSON.stringify(getProject().rooms);
 for(let i=0;i<fixtures.length;i++){
  const f=fixtures[i],room=getProject().rooms[f.room],label=document.createElement('label'),select=document.createElement('select');
  label.textContent=`${f.name} · ${room?.name||'ambiente'} · confiança estimada ${Math.round(f.confidence*100)}% `;
  select.append(new Option('Não vincular',''));
  for(const cat of getProject().catalog.filter(c=>c.kind===(f.category==='tv'?'media_player':'climate')))select.append(new Option(cat.name,cat.id));
  select.onchange=()=>choices[i]=select.value;label.append(select);form.append(label,document.createElement('br'));
 }
 const save=document.createElement('button');save.type='submit';save.textContent='Confirmar vínculos selecionados';form.append(save);
 form.onsubmit=e=>{e.preventDefault();try{const p=getProject();if(JSON.stringify(p.rooms)!==snapshot)throw new Error('Os ambientes mudaram. Analise a planta novamente.');onApply(fixtureBindings(p,fixtures,choices));root.replaceChildren();}catch(err){note.textContent=err.message;}};
 root.append(form);
}
