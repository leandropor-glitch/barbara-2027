// Proposals are drafts. The host must mount this only inside the real Casa4D editor.
export function acceptProposals(project, proposals, selected, catalog) {
  const next=structuredClone(project), known=new Map(catalog.map(d=>[d.id,d]));
  const used=new Set(next.devices.map(d=>d.catalogId));
  for(const p of proposals){
    if(!selected.includes(p.catalogId))continue;
    if(!known.has(p.catalogId)||used.has(p.catalogId)||!next.rooms.some(r=>r.id===p.roomId))throw new Error('invalid_proposal');
    used.add(p.catalogId);
    next.devices.push({id:crypto.randomUUID(),catalogId:p.catalogId,roomId:p.roomId,position:[...p.position]});
  }
  return next; // Server PUT validates polygon and authenticated catalog again.
}
export async function mountReview({root,request,onSaved=()=>{}}){
  const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  root.replaceChildren(node('h3','Revisar posicionamento'));
  const note=node('p','Sugestões por nome do catálogo. A posição não foi medida na casa.');root.append(note);
  const load=node('button','Sugerir posições');load.type='button';root.append(load);
  load.addEventListener('click',async()=>{
    load.disabled=true;
    try{
      const [context,result,current]=await Promise.all([request('/barbara/api/casa4d/context'),request('/barbara/api/casa4d/proposals',{method:'POST',body:{}}),request('/barbara/api/casa4d/project')]);
      const project=current.project;if(!project)throw new Error('Primeiro salve a planta e os ambientes.');
      const selected=new Set(),form=node('form','');
      for(const proposal of result.proposals){
        const entity=context.catalog.find(d=>d.id===proposal.catalogId),room=project.rooms.find(r=>r.id===proposal.roomId);
        const label=node('label',`${entity?.name||proposal.catalogId} → ${room?.name||proposal.roomId}`);
        const box=document.createElement('input');box.type='checkbox';box.addEventListener('change',()=>box.checked?selected.add(proposal.catalogId):selected.delete(proposal.catalogId));label.prepend(box);
        label.title=proposal.reason+' Confiança heurística '+Math.round(proposal.score*100)+'%. Apenas edição, sem acionar o dispositivo.';
        form.append(label,node('br',''));
      }
      if(!result.proposals.length)form.append(node('p','Nenhum vínculo seguro sugerido. Posicione manualmente no editor.'));
      const save=node('button','Confirmar posições selecionadas');save.type='submit';form.append(save);
      form.addEventListener('submit',async e=>{
        e.preventDefault();save.disabled=true;
        try{
          // Refuse overwriting a project edited while the review was open.
          const latest=await request('/barbara/api/casa4d/project');
          if(JSON.stringify(latest.project)!==JSON.stringify(project))throw new Error('A planta mudou. Gere as sugestões novamente.');
          const updated=acceptProposals(project,result.proposals,[...selected],context.catalog);
          const saved=await request('/barbara/api/casa4d/project',{method:'PUT',body:{project:updated}});
          note.textContent='Posições confirmadas. Nenhum aparelho foi acionado.';await onSaved(saved.project);form.remove();
        }catch(err){note.textContent=err.message;}finally{save.disabled=false;}
      });
      root.querySelector('form')?.remove();root.append(form);
    }catch(err){note.textContent=err.message;}finally{load.disabled=false;}
  });
}
