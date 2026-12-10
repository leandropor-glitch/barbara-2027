import {validateProject} from '../model.mjs';
import {readGeometry,addProtocolGeometry,filterFloor} from './geometry-scene.mjs';

/** Builds only persisted geometry, furniture and device bindings; no guessed contents. */
export function buildProjectScene(T, raw, {floor}={}) {
  const input=filterFloor(raw,floor),project=validateProject(input),protocolGeo=readGeometry(input);
  if(!project.rooms.length)throw new Error('Salve pelo menos um cômodo antes de abrir a cena 3D.');
  const scale=project.metersPerUnit;
  if(!Number.isFinite(scale)||scale<=0)throw new Error('Calibre uma medida da planta antes de abrir a cena 3D.');
  const pts=project.rooms.flatMap(r=>r.points),xs=pts.map(p=>p[0]*scale),zs=pts.map(p=>p[1]*scale);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
  const xy=p=>[p[0]*scale-cx,p[1]*scale-cz];
  const group=new T.Group(),ceiling=new T.Group(),cutaway=new T.Group(),lights=[];
  group.name=project.name;ceiling.name='Forros dos cômodos';cutaway.name='Paredes da planta';group.add(cutaway,ceiling);ceiling.visible=false;
  const material=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness});
  const stone=material(0xd5cfc3,.62),wall=material(0xe8e4da,.9),oak=material(0xaa957c,.55),fabric=material(0xd9d0be,.96),dark=material(0x363a37,.4),white=material(0xeae6dc,.5);
  const mesh=(geo,mat,x=0,y=0,z=0,parent=group)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
  const box=(w,h,d,mat,x,y,z,p=group)=>mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,p);
  const cyl=(r,h,mat,x,y,z,p=group)=>mesh(new T.CylinderGeometry(r,r,h,32),mat,x,y,z,p);
  const soft=(rx,ry,rz,mat,x,y,z,p=group,power=.6)=>{
    const g=new T.SphereGeometry(1,64,32),a=g.attributes.position,f=v=>Math.sign(v)*Math.pow(Math.abs(v),power);
    for(let i=0;i<a.count;i++)a.setXYZ(i,rx*f(a.getX(i)),ry*f(a.getY(i)),rz*f(a.getZ(i)));
    g.computeVertexNormals();return mesh(g,mat,x,y,z,p);
  };
  let area=0;
  for(const room of project.rooms){
    const poly=room.points.map(xy),shape=new T.Shape();poly.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    const floorGeo=new T.ShapeGeometry(shape);floorGeo.rotateX(-Math.PI/2);
    const floor=mesh(floorGeo,stone,0,.001,0);floor.name=room.name;floor.userData={roomId:room.id};
    const top=mesh(floorGeo.clone(),wall,0,room.height,0,ceiling);top.material=wall.clone();top.material.side=T.DoubleSide;top.name=room.name;
    area+=Math.abs(poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length];return a+p[0]*q[1]-q[0]*p[1];},0))/2;
  }
  // Split collinear edges at every saved vertex, so partial shared walls deduplicate too.
  const vertices=project.rooms.flatMap(r=>r.points.map(xy)),edges=new Map(),eps=1e-6;
  const keyPoint=p=>p.map(v=>v.toFixed(5)).join(',');
  for(const room of project.rooms){
    const poly=room.points.map(xy);
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
      const cuts=[0,1];for(const p of vertices){const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len2;if(t>eps&&t<1-eps&&Math.abs((p[0]-a[0])*dz-(p[1]-a[1])*dx)<eps)cuts.push(t);}
      const sorted=[...new Set(cuts.map(t=>Math.round(t*1e9)/1e9))].sort((a,b)=>a-b);
      for(let j=0;j<sorted.length-1;j++){
        const p=[a[0]+dx*sorted[j],a[1]+dz*sorted[j]],q=[a[0]+dx*sorted[j+1],a[1]+dz*sorted[j+1]],key=[keyPoint(p),keyPoint(q)].sort().join('|');
        const old=edges.get(key);if(old)old.height=Math.max(old.height,room.height);else edges.set(key,{p,q,height:room.height});
      }
    }
  }
  let protocolStats=null;
  if(protocolGeo){
    const k=scale/protocolGeo.mpu,toScene=m=>[m[0]*k-cx,m[1]*k-cz];
    protocolStats=addProtocolGeometry(T,protocolGeo,toScene,{group,cutaway,mesh,box,materials:{wall,oak,white}});
  }
  // Com geometria do protocolo, completa só os contornos de cômodo que a IA não cobriu com parede.
  let fallbackEdges=[...edges.values()];
  if(protocolGeo){
    const k=scale/protocolGeo.mpu,segs=protocolGeo.paredes.map(w=>[[w.inicio[0]*k-cx,w.inicio[1]*k-cz],[w.fim[0]*k-cx,w.fim[1]*k-cz]]);
    const dist=(pt,[a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1e-9,t=Math.max(0,Math.min(1,((pt[0]-a[0])*dx+(pt[1]-a[1])*dz)/l2));return Math.hypot(pt[0]-a[0]-t*dx,pt[1]-a[1]-t*dz);};
    const covered=pt=>segs.some(s=>dist(pt,s)<.35);
    fallbackEdges=fallbackEdges.filter(({p,q})=>{const n=Math.max(2,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.5));let miss=0;for(let i=0;i<=n;i++){if(!covered([p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n]))miss++;}return miss/(n+1)>.5;});
  }
  for(const {p,q,height} of fallbackEdges){
    const dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);
    const m=box(len,height,.10,wall,(p[0]+q[0])/2,height/2,(p[1]+q[1])/2,cutaway);m.rotation.y=-Math.atan2(dz,dx);m.userData.visualThicknessAssumed=.10;
    const base=box(len,.065,.012,oak,(p[0]+q[0])/2,.033,(p[1]+q[1])/2,cutaway);base.rotation.y=m.rotation.y;
  }
  for(const o of project.objects){
    const [x,z]=xy(o.position),g=new T.Group();g.position.set(x,0,z);g.rotation.y=-o.rotation*Math.PI/180;g.name=o.type;g.userData={objectId:o.id,roomId:o.roomId};group.add(g);
    const w=o.width,d=o.depth;
    if(o.type==='table'){
      soft(w/2,.035,d/2,oak,0,.75,0,g,.32);
      for(const xx of [-w*.36,w*.36])for(const zz of [-d*.34,d*.34])cyl(.025,.7,dark,xx,.36,zz,g);
    }else if(o.type==='sofa'){
      soft(w/2,.21,d/2,fabric,0,.28,0,g,.62);soft(w*.48,.11,d*.47,fabric,0,.49,0,g,.6);
      const n=Math.max(1,Math.round(w/.9));for(let i=0;i<n;i++)soft(w/n*.46,.27,d*.16,fabric,-w/2+w/n*(i+.5),.75,d*.31,g,.6);
    }else if(o.type==='bed'){
      soft(w/2,.12,d/2,oak,0,.19,0,g,.3);soft(w*.48,.16,d*.48,fabric,0,.41,0,g,.4);
      soft(w/2,.5,.055,fabric,0,.55,-d*.46,g,.3);
      const n=w>1.2?2:1;for(let i=0;i<n;i++)soft(w/n*.4,.08,Math.min(.22,d*.15),white,-w/2+w/n*(i+.5),.61,-d*.3,g,.55);
      box(w*.95,.016,d*.3,material(0x8d9181,.98),0,.58,d*.2,g);
    }else if(o.type==='cabinet'){
      box(w,2.05,d,oak,0,1.025,0,g);const n=Math.max(1,Math.round(w/.6));
      for(let i=0;i<n;i++){box(w/n-.012,1.99,.018,white,-w/2+w/n*(i+.5),1.025,d/2+.01,g);box(.008,.23,.018,dark,-w/2+w/n*(i+.8),1.01,d/2+.032,g);}
    }
  }
  // Placement depicts an existing binding, not a successful connection or a device state.
  for(const d of project.devices){
    const [x,z]=xy(d.position),room=project.rooms.find(r=>r.id===d.roomId),g=new T.Group();g.position.set(x,0,z);g.userData={bindingId:d.id,catalogId:d.catalogId,roomId:d.roomId,state:'unknown'};group.add(g);
    const visual=d.visual;
    if(visual==='ac'){
      soft(.4,.12,.09,white,0,Math.min(room.height-.2,2.3),0,g,.3);
      box(.67,.016,.012,dark,0,Math.min(room.height-.23,2.27),.09,g);
    }else if(visual==='tv'){
      box(1.12,.66,.06,dark,0,1.15,0,g);
      box(.95,.50,.012,white,0,1.15,.037,g);
    }else if(visual==='table-lamp'){
      cyl(.09,.018,dark,0,.71,0,g);cyl(.009,.32,dark,0,.88,0,g);
      mesh(new T.CylinderGeometry(.09,.15,.2,32,1,true),white,0,1.08,0,g);
    }else if(visual==='ceiling-light'){
      cyl(.12,.035,white,0,room.height-.04,0,g);
    }else if(visual==='ambient-light'){
      box(.3,.018,.025,white,0,.07,0,g);
    }else{
      cyl(.06,.012,dark,0,.025,0,g);
    }
  }
  let meshes=0,triangles=0;group.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  const height=Math.max(...project.rooms.map(r=>r.height));
  const roomBounds=r=>{
    const p=r.points.map(xy),xx=p.map(v=>v[0]),zz=p.map(v=>v[1]),minx=Math.min(...xx),maxx=Math.max(...xx),minz=Math.min(...zz),maxz=Math.max(...zz);
    const levels=[...new Set(zz)].sort((a,b)=>a-b);
    let best=null;
    // Mid-band scanlines never pass through a polygon vertex. Paired crossings
    // describe wholly interior intervals, including concave and diagonal rooms.
    for(let k=0;k<levels.length-1;k++){
      const z=(levels[k]+levels[k+1])/2,crossings=[];
      for(let i=0;i<p.length;i++){
        const a=p[i],b=p[(i+1)%p.length];
        if((a[1]>z)!==(b[1]>z))crossings.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      crossings.sort((a,b)=>a-b);
      for(let i=0;i+1<crossings.length;i+=2){const lo=crossings[i],hi=crossings[i+1];if(!best||hi-lo>best.hi-best.lo)best={lo,hi,z};}
    }
    if(!best||best.hi<=best.lo)throw new Error('Não foi possível posicionar a câmera dentro do cômodo.');
    const span=best.hi-best.lo,center=[(best.lo+best.hi)/2,best.z];
    return {id:r.id,name:r.name,center,boundingCenter:[(minx+maxx)/2,(minz+maxz)/2],width:maxx-minx,depth:maxz-minz,height:r.height,
      cameraPosition:[best.lo+span*.22,Math.min(1.6,r.height*.6),best.z],cameraTarget:[best.lo+span*.78,Math.min(1.3,r.height*.48),best.z]};
  };
  const bounds={min:[minX-cx,0,minZ-cz],max:[maxX-cx,height,maxZ-cz],size:[maxX-minX,maxZ-minZ],height,rooms:project.rooms.map(roomBounds),center:[0,height/2,0],sourceCenter:[cx/scale,cz/scale],offset:[-cx,0,-cz],metersPerUnit:scale};
  return {group,lights,ceiling,cutaway,stats:{meshes,triangles,area,rooms:project.rooms.length,furniture:project.objects.length,deviceBindings:project.devices.length,confirmedDevices:0,wallSegments:protocolStats?protocolStats.wallSegments:edges.size,openingsCut:protocolStats?.openingsCut??0,automationPoints:protocolStats?.automationPoints??0,protocol:protocolStats?'CASA_4D_GEOMETRIC_MAPPING':null,units:'metres',assumedWallThickness:protocolStats?null:.10},bounds};
}
