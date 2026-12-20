import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

const SIZE = 15.24, HALF = SIZE / 2, FLOOR = 0;
const app = document.querySelector<HTMLDivElement>('#app')!;
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const stateEl = document.querySelector<HTMLElement>('#state')!;
const comboEl = document.querySelector<HTMLElement>('#combo')!;
const hud = document.querySelector<HTMLElement>('#hud')!;
const intro = document.querySelector<HTMLElement>('#intro')!;
const pauseLayer = document.querySelector<HTMLElement>('#pause')!;
const toast = document.querySelector<HTMLElement>('#toast')!;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#b9d1c6');
scene.fog = new THREE.Fog('#b9d1c6', 13, 31);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 80);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const hemi = new THREE.HemisphereLight('#f4f3df','#627d66',2.0); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d0',3.2);
sun.position.set(-7,12,5); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=12;sun.shadow.camera.bottom=-12;sun.shadow.bias=-.0003;scene.add(sun);

function toon(color:string, steps=4){ return new THREE.MeshToonMaterial({color,gradientMap:gradient}); }
const gradData = new Uint8Array([0,0,0,255,90,90,90,255,165,165,165,255,255,255,255,255]);
const gradient = new THREE.DataTexture(gradData,4,1); gradient.format=THREE.RGBAFormat;gradient.minFilter=THREE.NearestFilter;gradient.magFilter=THREE.NearestFilter;gradient.generateMipmaps=false;gradient.needsUpdate=true;
function mat(color:string){return toon(color)}
function box(parent:THREE.Object3D, size:THREE.Vector3, pos:THREE.Vector3, material:THREE.Material, cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z),material);m.position.copy(pos);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
function cylinder(parent:THREE.Object3D,r1:number,r2:number,h:number,pos:THREE.Vector3,material:THREE.Material){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,8),material);m.position.copy(pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}

const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE,SIZE),mat('#a6b887'));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
// Painted field lanes and edge treatment
const fieldLine= new THREE.MeshBasicMaterial({color:'#e5dfb8'});
for(let i=-2;i<=2;i++){const line=new THREE.Mesh(new THREE.PlaneGeometry(.018,SIZE-0.8),fieldLine);line.rotation.x=-Math.PI/2;line.position.set(i*2.7,.012,0);scene.add(line)}
const edgeMat=mat('#d6a06c'), wallMat=mat('#59766a');
for(const [x,z,sx,sz] of [[0,-HALF, SIZE,.16],[0,HALF,SIZE,.16],[-HALF,0,.16,SIZE],[HALF,0,.16,SIZE]] as number[][]){
 box(scene,new THREE.Vector3(sx,1.05,sz),new THREE.Vector3(x,.52,z),wallMat);
 const cap=box(scene,new THREE.Vector3(sx+.03,.09,sz+.03),new THREE.Vector3(x,1.08,z),edgeMat);
}
// wall posts and field dressing
for(let i=-3;i<=3;i++){for(const z of [-HALF+.08,HALF-.08]){cylinder(scene,.07,.07,1.12,new THREE.Vector3(i*2.1,.56,z),mat('#e2c99a'))}}
const propMat=mat('#738d68'), rockMat=mat('#c17e5d'), leafMat=mat('#d4a85f');
for(let i=0;i<24;i++){
 const a=i*2.399, r=5.8+(i%4)*.35, x=Math.cos(a)*r,z=Math.sin(a)*r;
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 cylinder(g,.10,.16,.48,new THREE.Vector3(0,.24,0),mat('#806b52'));
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.42+(i%3)*.1,1),i%4===0?leafMat:propMat);crown.position.y=.7;crown.scale.y=1.35;crown.castShadow=true;g.add(crown);
}
for(let i=0;i<18;i++){const x=Math.sin(i*8.1)*6.8,z=Math.cos(i*4.3)*6.8;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+(i%3)*.08,0),rockMat);rock.position.set(x,.13,z);rock.scale.y=.7;rock.castShadow=true;scene.add(rock)}
// Stylized clouds
for(let i=0;i<8;i++){const cloud=new THREE.Group();cloud.position.set((i-4)*4,7+(i%3),-13-(i%2)*4);scene.add(cloud);for(let j=0;j<4;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.55,8,6),new THREE.MeshBasicMaterial({color:'#e8e9d8'}));puff.position.set(j*.55,.1*(j%2),0);puff.scale.set(1,.55,.65);cloud.add(puff)}}

// Player character — rebuilt around continuous anatomical volumes and smooth tapered forms.
// Design cues are taken directly from the supplied reference: blue skin, swept dark hair,
// teal ribbed suit, orange shoulder/knee guards, polished forearm bracers and black boots.
const player = new THREE.Group(); scene.add(player);
const blue = mat('#168fd0'), blueLit = mat('#35b9ec'), blueShadow = mat('#126ca8');
const suit = mat('#124653'), suitMid = mat('#185969'), suitRib = mat('#287080');
const black = mat('#10191d'), bootMat = mat('#080d10'), orange = mat('#f07819');
const orangeHi = mat('#ff9b24'), silver = new THREE.MeshStandardMaterial({color:'#aebfc2',metalness:.78,roughness:.24});
const silverDark = mat('#53676c');
const gold = mat('#ffbd18');
const white = mat('#fff8e9'), iris = mat('#26375d'), hair = mat('#252a32'), hairHi = mat('#4a515d');
const faceDark = mat('#182b46');
const smooth = (g:THREE.BufferGeometry)=>{g.computeVertexNormals();return g};
// Rounded superellipsoids read as designed cartoon forms rather than inflated spheres.
const toonOutline = new THREE.MeshBasicMaterial({color:'#101820', side:THREE.BackSide});
function roundedFormGeometry(seg:number){
 const rings=Math.max(16,seg-4), radial=seg, power=.78;
 const signedPow=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),power);
 const positions:number[]=[], indices:number[]=[];
 for(let iy=0;iy<=rings;iy++){
  const phi=-Math.PI/2+Math.PI*iy/rings, cp=signedPow(Math.cos(phi)), sp=signedPow(Math.sin(phi));
  for(let ix=0;ix<=radial;ix++){
   const theta=2*Math.PI*ix/radial, ct=signedPow(Math.cos(theta)), st=signedPow(Math.sin(theta));
   positions.push(cp*ct,sp,cp*st);
  }
 }
 for(let iy=0;iy<rings;iy++)for(let ix=0;ix<radial;ix++){
  const a=iy*(radial+1)+ix,b=a+radial+1;
  indices.push(a,b,a+1,b,b+1,a+1);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const formGeometryCache=new Map<number,THREE.BufferGeometry>();
function ellipsoid(parent:THREE.Object3D,size:THREE.Vector3,pos:THREE.Vector3,material:THREE.Material,seg=24){
 let geometry=formGeometryCache.get(seg);if(!geometry){geometry=roundedFormGeometry(seg);formGeometryCache.set(seg,geometry);}
 const outline=new THREE.Mesh(geometry,toonOutline);outline.position.copy(pos);outline.scale.copy(size).multiplyScalar(1.035);outline.renderOrder=1;parent.add(outline);
 const m=new THREE.Mesh(geometry,material);
 m.position.copy(pos);m.scale.copy(size);m.castShadow=true;m.receiveShadow=true;m.renderOrder=2;parent.add(m);return m;
}
function tapered(parent:THREE.Object3D,top:number,bottom:number,length:number,pos:THREE.Vector3,material:THREE.Material){
 const g=smooth(new THREE.CylinderGeometry(top,bottom,length,24,8,true));
 const m=new THREE.Mesh(g,material);m.position.copy(pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function tube(parent:THREE.Object3D,points:THREE.Vector3[],radius:number,material:THREE.Material,segments=24){
 const curve=new THREE.CatmullRomCurve3(points);
 const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,radius,8,false),material);
 mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function ring(parent:THREE.Object3D,radius:number,tubeRadius:number,y:number,material:THREE.Material){
 const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tubeRadius,10,32),material);
 m.rotation.x=Math.PI/2;m.position.y=y;m.castShadow=true;parent.add(m);return m;
}
// Main body uses a continuous ring-built torso surface, with denser profile changes at waist,
// chest and shoulder transitions instead of a stack of primitive cylinders.
const torso=new THREE.Group();torso.position.y=1.04;player.add(torso);
function bodySurface(){
 const profile:[[number,number,number],...Array<[number,number,number]>]=[
  [-.47,.205,.135],[-.40,.245,.15],[-.28,.265,.15],[-.12,.245,.145],
  [.04,.255,.15],[.18,.315,.16],[.31,.355,.155],[.40,.315,.14],[.445,.20,.12]
 ];
 const verts:number[]=[],uv:number[]=[],indices:number[]=[];const radial=40;
 profile.forEach(([y,rx,rz],j)=>{for(let i=0;i<=radial;i++){const a=i/radial*Math.PI*2;verts.push(Math.cos(a)*rx,y,Math.sin(a)*rz);uv.push(i/radial,j/(profile.length-1));}});
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<radial;i++){const k=j*(radial+1)+i;indices.push(k,k+1,k+radial+1,k+1,k+radial+2,k+radial+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const m=new THREE.Mesh(g,blueLit);m.castShadow=true;m.receiveShadow=true;torso.add(m);
}
bodySurface();
// Fitted teal upper suit: shaped chest panel and collar follow the shoulders.
ellipsoid(torso,new THREE.Vector3(.325,.255,.165),new THREE.Vector3(0,.255,-.005),suit,32);
ellipsoid(torso,new THREE.Vector3(.315,.12,.15),new THREE.Vector3(0,.105,-.002),suitMid,32);
for(let side of [-1,1]){
 const pec=ellipsoid(torso,new THREE.Vector3(.155,.115,.045),new THREE.Vector3(side*.155,.265,-.145),suitMid,24);
 // Shoulder caps blend the chest into the upper arms.
 ellipsoid(torso,new THREE.Vector3(.17,.135,.15),new THREE.Vector3(side*.355,.29,0),blue,24);
}
const collar=new THREE.Mesh(new THREE.CylinderGeometry(.112,.112,.105,32),black);collar.position.y=.49;collar.castShadow=true;torso.add(collar);
const collarTrim=ring(torso,.113,.018,.455,silverDark);
// Suit ribbing: subtle curved horizontal stitch/ridge lines across the chest.
for(let y=.16;y<=.39;y+=.035){
 const t=(y-.16)/.23, w=.255+Math.sin(t*Math.PI)*.035;
 tube(torso,[new THREE.Vector3(-w,y,-.145),new THREE.Vector3(-w*.5,y-.006,-.178),new THREE.Vector3(0,y-.008,-.184),new THREE.Vector3(w*.5,y-.006,-.178),new THREE.Vector3(w,y,-.145)],.0045,suitRib,20);
}
// Waist seam and fitted trousers.
ellipsoid(torso,new THREE.Vector3(.245,.12,.14),new THREE.Vector3(0,-.405,0),blue,28);
const head=new THREE.Group();head.position.set(0,.70,0);torso.add(head);
// Neck and jaw blend into a sculpted, tapered head.
const neck=tapered(torso,.095,.105,.20,new THREE.Vector3(0,.49,0),blue);
ellipsoid(head,new THREE.Vector3(.185,.245,.158),new THREE.Vector3(0,.015,0),blueLit,32);
ellipsoid(head,new THREE.Vector3(.145,.105,.13),new THREE.Vector3(0,-.105,-.018),blue,28); // jaw
for(const s of [-1,1])ellipsoid(head,new THREE.Vector3(.035,.06,.035),new THREE.Vector3(s*.183,.015,0),blue,20);
// Face planes and features are deliberately restrained to match the stylized reference.
ellipsoid(head,new THREE.Vector3(.105,.058,.018),new THREE.Vector3(0,-.005,-.145),blue,24);
for(const s of [-1,1]){
 ellipsoid(head,new THREE.Vector3(.061,.036,.018),new THREE.Vector3(s*.073,.055,-.139),blueShadow,20);
 ellipsoid(head,new THREE.Vector3(.047,.021,.014),new THREE.Vector3(s*.073,.055,-.153),white,20);
 ellipsoid(head,new THREE.Vector3(.018,.021,.012),new THREE.Vector3(s*.073,.055,-.166),iris,16);
 ellipsoid(head,new THREE.Vector3(.007,.009,.006),new THREE.Vector3(s*.078,.058,-.174),black,12);
 tube(head,[new THREE.Vector3(s*.12,.105,-.14),new THREE.Vector3(s*.075,.118,-.155),new THREE.Vector3(s*.035,.105,-.16)],.009,blueShadow,12);
}
ellipsoid(head,new THREE.Vector3(.023,.045,.027),new THREE.Vector3(0,.005,-.166),blue,20);
tube(head,[new THREE.Vector3(-.052,-.073,-.145),new THREE.Vector3(0,-.087,-.16),new THREE.Vector3(.052,-.073,-.145)],.006,faceDark,16);
// Swept-back dark hair cap and sculpted locks framing forehead and ears.
ellipsoid(head,new THREE.Vector3(.195,.105,.17),new THREE.Vector3(0,.19,.012),hair,28);
ellipsoid(head,new THREE.Vector3(.17,.075,.12),new THREE.Vector3(0,.235,.025),hairHi,24);
for(let s of [-1,1]){
 tube(head,[new THREE.Vector3(s*.02,.255,.02),new THREE.Vector3(s*.105,.275,.04),new THREE.Vector3(s*.18,.22,.025),new THREE.Vector3(s*.205,.13,-.015)],.045,hair,20);
 tube(head,[new THREE.Vector3(s*.12,.23,-.025),new THREE.Vector3(s*.18,.18,-.045),new THREE.Vector3(s*.19,.07,-.04)],.027,hairHi,16);
 tube(head,[new THREE.Vector3(s*.16,.18,.04),new THREE.Vector3(s*.205,.11,.015),new THREE.Vector3(s*.19,-.015,.005)],.022,hair,16);
}
for(let i=0;i<5;i++){
 const x=(i-2)*.065;
 tube(head,[new THREE.Vector3(x,.245,.025),new THREE.Vector3(x*.9,.29,.035),new THREE.Vector3(x*.72,.265,-.08)],.025,i%2?hair:hairHi,14);
}
// Orange shoulder armor sits over the suit and follows the shoulder slope.
for(const s of [-1,1]){
 const pad=ellipsoid(torso,new THREE.Vector3(.145,.105,.18),new THREE.Vector3(s*.355,.405,-.005),orange,24);
 pad.rotation.z=s*.28;
 tube(torso,[new THREE.Vector3(s*.27,.47,-.095),new THREE.Vector3(s*.35,.49,-.13),new THREE.Vector3(s*.43,.43,-.11)],.012,orangeHi,12);
}
// Gold chest insignia.
ellipsoid(torso,new THREE.Vector3(.052,.047,.018),new THREE.Vector3(.205,.31,-.171),gold,20);
ellipsoid(torso,new THREE.Vector3(.016,.017,.009),new THREE.Vector3(.205,.31,-.19),suit,16);
// Arms: separate shoulder/elbow pivots with smooth, tapered anatomical volumes.
const arms:THREE.Group[]=[];const legs:THREE.Group[]=[];
function makeArm(side:number){
 const upper=new THREE.Group();upper.position.set(side*.43,.31,0);torso.add(upper);arms.push(upper);
 ellipsoid(upper,new THREE.Vector3(.125,.155,.13),new THREE.Vector3(0,-.06,0),blue,24);
 const bicep=ellipsoid(upper,new THREE.Vector3(.115,.205,.115),new THREE.Vector3(side*.015,-.22,0),blueLit,28);bicep.rotation.z=side*-.12;
 const elbow=new THREE.Group();elbow.position.set(side*.025,-.405,0);upper.add(elbow);
 ellipsoid(elbow,new THREE.Vector3(.075,.075,.078),new THREE.Vector3(0,0,0),blue,20);
 // Long tapered forearm, bright metal shell and dark end fittings.
 const fore=ellipsoid(elbow,new THREE.Vector3(.092,.235,.09),new THREE.Vector3(0,-.205,-.002),blue,24);fore.rotation.z=side*-.08;
 const bracer=ellipsoid(elbow,new THREE.Vector3(.099,.205,.095),new THREE.Vector3(0,-.215,-.015),silver,28);bracer.rotation.z=side*-.08;
 ring(elbow,.087,.014,-.085,silverDark);
 ring(elbow,.081,.012,-.36,silverDark);
 ellipsoid(elbow,new THREE.Vector3(.073,.092,.075),new THREE.Vector3(0,-.445,-.01),blue,24);
 // Simplified but shaped hand with palm and four separated fingers.
 const hand=new THREE.Group();hand.position.set(0,-.48,-.012);elbow.add(hand);
 ellipsoid(hand,new THREE.Vector3(.078,.095,.055),new THREE.Vector3(0,-.025,-.025),blueLit,24);
 for(let f=0;f<4;f++){
  const fx=(f-1.5)*.032, len=.065+(f===1?0:.008);
  const finger=ellipsoid(hand,new THREE.Vector3(.017,len,.019),new THREE.Vector3(fx,-.115,-.03),blue,16);
  finger.rotation.z=(f-1.5)*-.12;
 }
 ellipsoid(hand,new THREE.Vector3(.023,.055,.022),new THREE.Vector3(-side*.075,-.065,-.035),blue,16).rotation.z=side*.65;
}
makeArm(-1);makeArm(1);
// Legs attach at the pelvis and use continuous tapered thigh/calf silhouettes.
function makeLeg(side:number){
 const hip=new THREE.Group();hip.position.set(side*.145,.60,0);player.add(hip);legs.push(hip);
 const thigh=ellipsoid(hip,new THREE.Vector3(.155,.34,.15),new THREE.Vector3(0,-.22,0),suit,28);
 thigh.rotation.z=side*-.035;
 // Ribbed textile detail follows the front of the thighs.
 for(let i=0;i<5;i++){
  const y=-.12-i*.052;
  tube(hip,[new THREE.Vector3(-.095,y,-.118),new THREE.Vector3(0,y-.008,-.151),new THREE.Vector3(.095,y,-.118)],.004,suitRib,14);
 }
 const knee=new THREE.Group();knee.position.y=-.49;hip.add(knee);
 ellipsoid(knee,new THREE.Vector3(.112,.105,.115),new THREE.Vector3(0,0,0),suitMid,24);
 ellipsoid(knee,new THREE.Vector3(.12,.052,.13),new THREE.Vector3(0,-.045,0),black,24);
 const calf=ellipsoid(knee,new THREE.Vector3(.105,.245,.115),new THREE.Vector3(0,-.22,.005),suit,28);
 calf.rotation.z=side*.025;
 // Orange double knee/boot cuff, black edging.
 const cuff1=ellipsoid(knee,new THREE.Vector3(.12,.052,.13),new THREE.Vector3(0,-.075,0),black,24);
 ellipsoid(knee,new THREE.Vector3(.12,.042,.132),new THREE.Vector3(0,-.105,-.004),orange,24);
 ellipsoid(knee,new THREE.Vector3(.115,.036,.128),new THREE.Vector3(0,-.15,-.004),orangeHi,24);
 ellipsoid(knee,new THREE.Vector3(.12,.035,.13),new THREE.Vector3(0,-.19,0),black,24);
 // Tall boot shaft, ankle transition, shaped toe and sole.
 ellipsoid(knee,new THREE.Vector3(.095,.22,.105),new THREE.Vector3(0,-.405,.005),bootMat,24);
 ellipsoid(knee,new THREE.Vector3(.105,.105,.16),new THREE.Vector3(0,-.56,-.055),bootMat,24);
 ellipsoid(knee,new THREE.Vector3(.11,.028,.17),new THREE.Vector3(0,-.625,-.055),black,20);
 ellipsoid(knee,new THREE.Vector3(.018,.018,.012),new THREE.Vector3(side*.04,-.55,-.205),silverDark,12);
}
makeLeg(-1);makeLeg(1);
// Belt: fitted dark band with segmented orange keepers and oversized gold center buckle.
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.255,.255,.105,40),black);belt.position.set(0,-.37,0);belt.castShadow=true;torso.add(belt);
for(const s of [-1,1]){
 for(let i=0;i<3;i++){
  const keeper=box(torso,new THREE.Vector3(.035,.115,.035),new THREE.Vector3(s*(.13+i*.055),-.37,-.245),i===1?orangeHi:orange);
  keeper.rotation.z=s*.04;
 }
 box(torso,new THREE.Vector3(.07,.12,.045),new THREE.Vector3(s*.235,-.37,-.21),silverDark);
}
ellipsoid(torso,new THREE.Vector3(.105,.095,.035),new THREE.Vector3(0,-.37,-.257),gold,24);
ellipsoid(torso,new THREE.Vector3(.075,.065,.016),new THREE.Vector3(0,-.37,-.286),orangeHi,20);
// Keep the model clean: no nested per-part outline duplicates. Toon lighting provides the
// cel-shaded read; silhouette is defined by the coherent body volumes and strong value blocks.
const FOOT_OFFSET = .055; // sole clearance derived from the lowest boot geometry
player.position.set(0,FOOT_OFFSET,2.4);
const proceduralPlayerParts=[...player.children];
let externalMixer:THREE.AnimationMixer|null=null;
let externalClips:THREE.AnimationClip[]=[];
let activeExternalClip:THREE.AnimationAction|null=null;
const externalRig:{leftArm:THREE.Bone|null;rightArm:THREE.Bone|null;leftLeg:THREE.Bone|null;rightLeg:THREE.Bone|null;hips:THREE.Bone|null}={leftArm:null,rightArm:null,leftLeg:null,rightLeg:null,hips:null};
const externalBindPose=new Map<THREE.Bone,{rotation:THREE.Euler;position:THREE.Vector3}>();
async function loadRiggedPlayer(){
 const loader=new GLTFLoader();
 const modelUrl='https://huggingface.co/three-ws/avatars/resolve/main/boss-vernington.glb';
 try{
  const gltf=await loader.loadAsync(modelUrl);
  const model=gltf.scene;
  model.rotation.y=Math.PI;
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  const height=Math.max(.001,bounds.max.y-bounds.min.y);
  model.scale.setScalar(1.82/height);
  model.updateMatrixWorld(true);
  const fitted=new THREE.Box3().setFromObject(model);
  model.position.x-=(fitted.min.x+fitted.max.x)*.5;
  model.position.z-=(fitted.min.z+fitted.max.z)*.5;
  model.position.y-=fitted.min.y+FOOT_OFFSET;
  model.traverse(node=>{
   if(node instanceof THREE.Mesh){
    node.castShadow=true;node.receiveShadow=true;
    if(node instanceof THREE.SkinnedMesh)node.frustumCulled=false;
    const convert=(source:THREE.Material)=>{
     const p=source as THREE.MeshStandardMaterial;
     const toonMaterial=new THREE.MeshToonMaterial({
      color:p.color?.clone()??new THREE.Color('#ffffff'),map:p.map??null,
      alphaMap:p.alphaMap??null,normalMap:p.normalMap??null,
      normalScale:p.normalScale?.clone()??new THREE.Vector2(1,1),
      transparent:source.transparent,opacity:source.opacity,side:source.side,
      depthWrite:source.depthWrite,vertexColors:p.vertexColors??false,gradientMap:gradient
     });
     toonMaterial.name=source.name+' (cel shaded)';
     return toonMaterial;
    };
    node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
   }
  });
  proceduralPlayerParts.forEach(part=>part.visible=false);
  player.add(model);
  player.position.y=FOOT_OFFSET;
  externalMixer=new THREE.AnimationMixer(model);
  const bones:THREE.Bone[]=[];
  model.traverse(node=>{if((node as THREE.Bone).isBone)bones.push(node as THREE.Bone);});
  const pick=(pattern:RegExp)=>bones.find(b=>pattern.test(b.name.toLowerCase()))??null;
  externalRig.leftArm=pick(/left.*(upper.?arm|arm$)|upper.?arm.*left|arm_l/);
  externalRig.rightArm=pick(/right.*(upper.?arm|arm$)|upper.?arm.*right|arm_r/);
  externalRig.leftLeg=pick(/left.*(upleg|upper.?leg|thigh)|thigh.*left|leg_l/);
  externalRig.rightLeg=pick(/right.*(upleg|upper.?leg|thigh)|thigh.*right|leg_r/);
  externalRig.hips=pick(/hips|pelvis/);
  bones.forEach(b=>externalBindPose.set(b,{rotation:b.rotation.clone(),position:b.position.clone()}));
  const idle=gltf.animations.find(c=>/idle|stand|breath/i.test(c.name));
  if(idle){activeExternalClip=externalMixer.clipAction(idle);activeExternalClip.play();}
  console.info('[Player] Hugging Face rigged GLB loaded',{height:1.82,bones:bones.map(b=>b.name),animations:gltf.animations.map(c=>c.name)});
 }catch(error){console.warn('[Player] Hugging Face GLB failed; procedural fallback remains active.',error);}
}
void loadRiggedPlayer();
function updateExternalCharacter(dt:number){
 if(!externalMixer)return;
 const moving=Math.hypot(velocity.x,velocity.z)>.18;
 const phase=clock.elapsedTime*8.5;
 const stride=moving?Math.min(1,Math.hypot(velocity.x,velocity.z)/2.8):0;
 const desired=action==='PUNCH'?externalClips.find(c=>/punch|attack|jab|hook/i.test(c.name)):
  !grounded?externalClips.find(c=>/jump|fall/i.test(c.name)):
  moving?externalClips.find(c=>/run/i.test(c.name))??externalClips.find(c=>/walk|locomotion/i.test(c.name)):
  externalClips.find(c=>/idle|stand|breath/i.test(c.name));
 if(desired){
  const next=externalMixer.clipAction(desired);
  if(next!==activeExternalClip){next.reset().fadeIn(.18).play();activeExternalClip?.fadeOut(.18);activeExternalClip=next;}
 }
 externalMixer.update(dt);
 // If the downloaded GLB has no matching locomotion clips, drive the detected
 // humanoid joints procedurally so the imported rig does not remain frozen.
 if(!desired){
  const apply=(bone:THREE.Bone|null,axis:'x'|'y'|'z',offset:number)=>{
   if(!bone)return;const base=externalBindPose.get(bone);if(!base)return;
   bone.rotation[axis]=base.rotation[axis]+offset;
  };
  apply(externalRig.leftLeg,'x',Math.sin(phase)*.58*stride);
  apply(externalRig.rightLeg,'x',-Math.sin(phase)*.58*stride);
  apply(externalRig.leftArm,'z',-Math.sin(phase)*.24*stride);
  apply(externalRig.rightArm,'z',Math.sin(phase)*.24*stride+(action==='PUNCH'?-0.72:0));
  if(externalRig.hips){
   const base=externalBindPose.get(externalRig.hips)!;
   externalRig.hips.position.y=base.position.y+Math.abs(Math.sin(phase*2))*.025*stride;
  }
 }
}


// Training dummy
const dummy=new THREE.Group();dummy.position.set(0,0,-3.3);scene.add(dummy);
const dummyMat=mat('#e1b45e'), dummyDark=mat('#775c42');
cylinder(dummy,.17,.22,1.1,new THREE.Vector3(0,.55,0),dummyMat);
const dHead=new THREE.Mesh(new THREE.SphereGeometry(.23,10,8),dummyMat);dHead.position.y=1.25;dHead.castShadow=true;dummy.add(dHead);
box(dummy,new THREE.Vector3(.75,.12,.22),new THREE.Vector3(0,.85,0),dummyDark);
const dummyRing=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,24),mat('#d65d3e'));dummyRing.rotation.x=Math.PI/2;dummyRing.position.y=.04;dummy.add(dummyRing);
// Dummy uses the same clean toon silhouette without nested outline geometry.

type Action='IDLE'|'WALK'|'RUN'|'JUMP'|'FALL'|'LAND'|'CROUCH'|'CROUCH WALK'|'PUNCH'|'HIT'|'RECOVERY';
let action:Action='IDLE', started=false, paused=false, crouch=false, vertical=0, grounded=true, coyote=.12, jumpHeld=0, attackTime=0, combo=0, comboWindow=0, hitFlash=0, landTime=0;
const keys=new Set<string>(), velocity=new THREE.Vector3(), wish=new THREE.Vector3();
let mobileMoveX=0, mobileMoveY=0;
let movePointerId:number|null=null, lookPointerId:number|null=null;
let moveCenter={x:0,y:0}, lookLast={x:0,y:0};
let yaw=0, pitch=-.16, cameraDistance=4.8, cameraHeight=2.1, pointerLocked=false;
const clock=new THREE.Clock();
const forward=new THREE.Vector3(), right=new THREE.Vector3(), desiredCam=new THREE.Vector3(), lookTarget=new THREE.Vector3();
const raycaster=new THREE.Raycaster();

function setAction(next:Action){if(action!==next){action=next;stateEl.textContent=next;}}
function doJump(){if(!started||paused||(!grounded&&coyote<=0)||crouch)return;vertical=5.6;grounded=false;coyote=0;setAction('JUMP')}
function doAttack(){
 if(!started||paused||attackTime>0||crouch)return;
 if(comboWindow>0)combo=Math.min(combo+1,3);else combo=1;
 comboEl.textContent=String(combo).padStart(2,'0');attackTime=combo===1?.56:.62;comboWindow=.9;setAction('PUNCH');
}
function doCrouch(v:boolean){crouch=v}
function startGame(){started=true;paused=false;intro.classList.add('hidden');pauseLayer.classList.add('hidden');hud.classList.remove('hidden');toast.style.opacity='1';}
function pauseGame(){if(!started)return;paused=true;pauseLayer.classList.remove('hidden');}
function resumeGame(){paused=false;pauseLayer.classList.add('hidden');clock.getDelta()}
document.querySelector('#start')!.addEventListener('click',()=>{startGame();canvas.requestPointerLock?.()});
document.querySelector('#resume')!.addEventListener('click',resumeGame);
document.addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat)doJump();if(e.code==='Escape'&&started){if(!paused)pauseGame();else resumeGame()}if(e.code==='ShiftLeft'||e.code==='ShiftRight')doCrouch(true)});
document.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='ShiftLeft'||e.code==='ShiftRight')doCrouch(false)});
canvas.addEventListener('click',()=>{if(started&&!paused&&matchMedia('(pointer:fine)').matches)canvas.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===canvas});
document.addEventListener('mousemove',e=>{if(pointerLocked&&!paused){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0015,-.65,.3)}});
canvas.addEventListener('mousedown',e=>{if(e.button===0)doAttack()});
const bindHold=(id:string,down:()=>void,up?:()=>void)=>{const el=document.querySelector<HTMLElement>(id)!;el.addEventListener('pointerdown',e=>{e.preventDefault();down()});if(up){el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',up)}};
bindHold('#mobile-jump',doJump);bindHold('#mobile-hit',doAttack);bindHold('#mobile-crouch',()=>doCrouch(true),()=>doCrouch(false));
const moveZone=document.querySelector<HTMLElement>('#mobile-move-zone');
const moveKnob=document.querySelector<HTMLElement>('#mobile-move-knob');
const lookZone=document.querySelector<HTMLElement>('#mobile-look-zone');
const resetMobileMove=()=>{
 mobileMoveX=0;mobileMoveY=0;movePointerId=null;
 if(moveKnob)moveKnob.style.transform='translate(0px, 0px)';
};
if(moveZone&&moveKnob){
 const updateMoveStick=(e:PointerEvent)=>{
  const dx=e.clientX-moveCenter.x,dy=e.clientY-moveCenter.y;
  const maxRadius=46,dist=Math.hypot(dx,dy),scale=dist>maxRadius?maxRadius/dist:1;
  const x=dx*scale,y=dy*scale;
  mobileMoveX=THREE.MathUtils.clamp(x/maxRadius,-1,1);
  // Screen-up is forward; the movement vector uses a positive forward scalar.
  mobileMoveY=THREE.MathUtils.clamp(-y/maxRadius,-1,1);
  moveKnob.style.transform=`translate(${x}px, ${y}px)`;
 };
 moveZone.addEventListener('pointerdown',e=>{
  if(movePointerId!==null)return;
  e.preventDefault();movePointerId=e.pointerId;
  const rect=moveZone.getBoundingClientRect();
  moveCenter={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  moveZone.setPointerCapture(e.pointerId);updateMoveStick(e);
 });
 moveZone.addEventListener('pointermove',e=>{if(e.pointerId===movePointerId){e.preventDefault();updateMoveStick(e)}});
 const releaseMove=(e:PointerEvent)=>{if(e.pointerId===movePointerId)resetMobileMove()};
 moveZone.addEventListener('pointerup',releaseMove);
 moveZone.addEventListener('pointercancel',releaseMove);
 moveZone.addEventListener('lostpointercapture',resetMobileMove);
}
if(lookZone){
 lookZone.addEventListener('pointerdown',e=>{
  if(lookPointerId!==null)return;
  e.preventDefault();lookPointerId=e.pointerId;lookLast={x:e.clientX,y:e.clientY};
  lookZone.setPointerCapture(e.pointerId);
 });
 lookZone.addEventListener('pointermove',e=>{
  if(e.pointerId!==lookPointerId||paused)return;
  e.preventDefault();
  const dx=e.clientX-lookLast.x,dy=e.clientY-lookLast.y;
  lookLast={x:e.clientX,y:e.clientY};
  // Dragging right rotates the view right, matching desktop mouse-look.
  yaw-=dx*.0032;
  pitch=THREE.MathUtils.clamp(pitch-dy*.0027,-.65,.3);
 });
 const releaseLook=(e:PointerEvent)=>{if(e.pointerId===lookPointerId)lookPointerId=null};
 lookZone.addEventListener('pointerup',releaseLook);
 lookZone.addEventListener('pointercancel',releaseLook);
}
window.addEventListener('blur',()=>{resetMobileMove();lookPointerId=null;crouch=false;});


function animateCharacter(dt:number,speed:number){
 const moving=speed>.12, phase=clock.elapsedTime*9*Math.min(1,speed/2);
 const blend=moving?1:0;
 const crouchY=crouch?.68:1;
 torso.position.y=THREE.MathUtils.damp(torso.position.y,crouchY,10,dt);
 torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,crouch?.22:0,9,dt);
 const punch=action==='PUNCH'&&attackTime>0;
 arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,punch?-.15:Math.sin(phase)*.55*blend,12,dt);
 arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,punch?-.9: -Math.sin(phase)*.55*blend,12,dt);
 arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,punch?-.28:0,12,dt);
 legs[0].rotation.x=THREE.MathUtils.damp(legs[0].rotation.x,Math.sin(phase)*.72*blend+(grounded?0:-.2),12,dt);
 legs[1].rotation.x=THREE.MathUtils.damp(legs[1].rotation.x,-Math.sin(phase)*.72*blend+(grounded?0:.2),12,dt);
 player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-THREE.MathUtils.clamp(velocity.x*.035,-.16,.16),7,dt);
}

function update(dt:number){
 if(!started||paused)return;
 dt=Math.min(dt,.033);
 const keyboardX=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
 const keyboardForward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
 const inputX=THREE.MathUtils.clamp(keyboardX+mobileMoveX,-1,1);
 const inputForward=THREE.MathUtils.clamp(keyboardForward+mobileMoveY,-1,1);
 forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
 wish.set(0,0,0).addScaledVector(right,inputX).addScaledVector(forward,inputForward);
 if(wish.lengthSq()>1)wish.normalize();
 const maxSpeed=crouch?1.45:(keys.has('ControlLeft')||keys.has('ControlRight')?5.0:3.25);
 const target=wish.multiplyScalar(maxSpeed);
 const accel=grounded?14:5;
 velocity.x=THREE.MathUtils.damp(velocity.x,target.x,accel,dt);
 velocity.z=THREE.MathUtils.damp(velocity.z,target.z,accel,dt);
 player.position.x=THREE.MathUtils.clamp(player.position.x+velocity.x*dt,-HALF+.42,HALF-.42);
 player.position.z=THREE.MathUtils.clamp(player.position.z+velocity.z*dt,-HALF+.42,HALF-.42);
 if(grounded)coyote=.12;else coyote-=dt;
 if(!grounded){vertical-=(keys.has('Space')?15:23)*dt;player.position.y+=vertical*dt;if(player.position.y<=FOOT_OFFSET){player.position.y=FOOT_OFFSET;vertical=0;grounded=true;landTime=.18;setAction('LAND')}}
 if(attackTime>0){attackTime-=dt;if(attackTime<.28&&attackTime+dt>=.28){const d=player.position.distanceTo(dummy.position);const facing=new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);const toDummy=dummy.position.clone().sub(player.position).setY(0).normalize();if(d<1.65&&facing.dot(toDummy)>.25){hitFlash=.24;dummy.rotation.x=-.3;setTimeout(()=>dummy.rotation.x=0,160)}}if(attackTime<=0){attackTime=0;setAction('RECOVERY')}}
 if(comboWindow>0)comboWindow-=dt;else if(combo!==0){combo=0;comboEl.textContent='00'}
 if(hitFlash>0)hitFlash-=dt;
 if(landTime>0)landTime-=dt;
 const speed=Math.hypot(velocity.x,velocity.z);
 if(attackTime<=0){if(!grounded)setAction(vertical>0?'JUMP':'FALL');else if(landTime>0)setAction('LAND');else if(crouch)setAction(speed>.12?'CROUCH WALK':'CROUCH');else setAction(speed>.12?(maxSpeed>4?'RUN':'WALK'):'IDLE')}
 if(speed>.12){const face=Math.atan2(-velocity.x,-velocity.z);player.rotation.y += Math.atan2(Math.sin(face-player.rotation.y),Math.cos(face-player.rotation.y))*(1-Math.exp(-12*dt))}
 animateCharacter(dt,speed);
 updateExternalCharacter(dt);
 // Smooth follow camera, obstruction-aware distance.
 const desiredYaw=yaw;lookTarget.set(player.position.x,player.position.y+(crouch?1.05:1.48),player.position.z);
 desiredCam.set(player.position.x+Math.sin(desiredYaw)*cameraDistance*Math.cos(pitch),player.position.y+cameraHeight+Math.sin(-pitch)*cameraDistance,player.position.z+Math.cos(desiredYaw)*cameraDistance*Math.cos(pitch));
 camera.position.lerp(desiredCam,1-Math.exp(-7*dt));camera.lookAt(lookTarget);
 // Camera stays inside the arena bounds and above the ground.
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-HALF+.2,HALF-.2);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-HALF+.2,HALF-.2);camera.position.y=Math.max(.65,camera.position.y);
 if(pointerLocked)toast.style.opacity='0';
}

function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight)}
window.addEventListener('resize',resize);
function frame(){requestAnimationFrame(frame);const dt=clock.getDelta();update(dt);renderer.render(scene,camera)}
frame();