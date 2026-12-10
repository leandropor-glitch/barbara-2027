// Parametric decoration: metres, no device identity or control capability.
export const FURNITURE={table:{name:'Mesa',width:1.4,depth:.8,color:'#ad845d'},sofa:{name:'Sofá',width:2.2,depth:.9,color:'#77969d'},bed:{name:'Cama',width:1.6,depth:2,color:'#d4d9ca'},cabinet:{name:'Armário',width:1.8,depth:.55,color:'#94785e'}};
export function furnitureParts(o){
 const w=o.width,d=o.depth,c=FURNITURE[o.type]?.color;if(!c)throw Error('Tipo de mobília inválido');
 const parts=[],box=(x,y,width,depth,z,height,color=c)=>parts.push({x,y,width,depth,z,height,color});
 if(o.type==='table'){box(0,0,w,d,.7,.07);for(const x of [-1,1])for(const y of [-1,1])box(x*w*.4,y*d*.36,.06,.06,0,.7,'#58656a');}
 if(o.type==='sofa'){box(0,0,w,d,.12,.35);box(0,-d*.42,w,d*.16,.47,.38);for(const x of [-1,1])box(x*w*.45,0,w*.1,d,.47,.2);for(const x of [-.22,.22])box(x*w,d*.04,w*.4,d*.65,.47,.08,'#a1bac0');}
 if(o.type==='bed'){box(0,0,w,d,.1,.2,'#8c7564');box(0,0,w*.96,d*.95,.3,.22);box(0,-d*.46,w,d*.08,.3,.7,'#b09b82');for(const x of [-.24,.24])box(x*w,-d*.29,w*.42,d*.2,.52,.1,'#f6f1e4');box(0,d*.16,w*.96,d*.55,.52,.035,'#7e9f9b');}
 if(o.type==='cabinet'){box(0,0,w,d,0,2.1);for(const x of [-.25,.25])box(x*w,d*.46,w*.48,d*.08,.08,1.94,'#c4ad8e');}
 return parts;
}
export function renderFurniture(o,{project,scale,svg}){
 const g=svg('g',{'aria-label':`${FURNITURE[o.type].name} decorativo, sem conexão`});
 const a=o.rotation*Math.PI/180,point=(x,y,z)=>project([o.position[0]+(x*Math.cos(a)-y*Math.sin(a))/scale,o.position[1]+(x*Math.sin(a)+y*Math.cos(a))/scale],z);
 const face=(points,fill,opacity=1)=>g.append(svg('polygon',{points:points.map(p=>p.join(',')).join(' '),fill,stroke:'#233c43','stroke-width':.6,opacity}));
 const parts=furnitureParts(o).map(p=>({...p,depthSort:point(p.x,p.y,p.z)[1]})).sort((a,b)=>a.depthSort-b.depthSort);
 for(const p of parts){const corners=[[-1,-1],[1,-1],[1,1],[-1,1]],bottom=corners.map(([x,y])=>point(p.x+x*p.width/2,p.y+y*p.depth/2,p.z)),top=corners.map(([x,y])=>point(p.x+x*p.width/2,p.y+y*p.depth/2,p.z+p.height));for(let i=0;i<4;i++)face([bottom[i],bottom[(i+1)%4],top[(i+1)%4],top[i]],p.color,.82);face(top,p.color);}
 return g;
}
