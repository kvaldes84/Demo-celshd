import * as THREE from 'three';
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

// Player: blue-skinned retro-futurist adventurer, with a fitted teal suit,
// orange shoulder straps and knee bands, silver forearm guards, and black boots.
const player = new THREE.Group(); scene.add(player);
const blue = mat('#168fd0'), blueLight = mat('#35b9ec');
const suit = mat('#123e49'), suitLight = mat('#1b5660'), seam = mat('#39727a');
const black = mat('#10191b'), bootMat = mat('#080d10'), orange = mat('#f07819');
const silver = mat('#a9b8b5'), silverDark = mat('#657b7d'), gold = mat('#f4b51b');
const skin = blue, torso = new THREE.Group(); torso.position.y = 1.02; player.add(torso);
function ellipsoid(parent:THREE.Object3D, size:THREE.Vector3, pos:THREE.Vector3, material:THREE.Material, seg=12){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,seg,Math.max(8,seg-2)),material);
 m.position.copy(pos);m.scale.copy(size);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function band(parent:THREE.Object3D, radius:number, tube:number, y:number, material:THREE.Material){
 const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,20),material);
 m.rotation.x=Math.PI/2;m.position.y=y;m.castShadow=true;parent.add(m);return m;
}
// Blue body silhouette with a close-fitting dark teal chest panel.
ellipsoid(torso,new THREE.Vector3(.36,.43,.205),new THREE.Vector3(0,.02,0),blueLight);
const chest=ellipsoid(torso,new THREE.Vector3(.305,.35,.218),new THREE.Vector3(0,.045,-.045),suit,16);
chest.scale.z=1.02;
ellipsoid(torso,new THREE.Vector3(.255,.145,.18),new THREE.Vector3(0,-.365,0),blue);
ellipsoid(torso,new THREE.Vector3(.265,.105,.17),new THREE.Vector3(0,-.405,0),suit);
const neck=cylinder(torso,.105,.105,.16,new THREE.Vector3(0,.43,0),blue);
const head=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),blue);head.position.set(0,.68,0);head.scale.set(.86,1.12,.88);head.castShadow=true;torso.add(head);
// Ears, nose, expressive eyes and dark wavy hair cap with separate curls.
for(const x of [-.205,.205]) ellipsoid(torso,new THREE.Vector3(.045,.07,.045),new THREE.Vector3(x,.68,0),blue,8);
ellipsoid(torso,new THREE.Vector3(.045,.065,.045),new THREE.Vector3(0,.655,-.202),blue,8);
const hair=mat('#20252a'), hairHi=mat('#3d454b');
ellipsoid(torso,new THREE.Vector3(.235,.13,.225),new THREE.Vector3(0,.825,.015),hair,14);
for(let i=0;i<9;i++){
 const a=(i/9)*Math.PI*2;
 ellipsoid(torso,new THREE.Vector3(.065,.105,.07),new THREE.Vector3(Math.cos(a)*.17,.79+Math.sin(i*2.1)*.025,Math.sin(a)*.15),i%3===0?hairHi:hair,8);
}
for(const x of [-.085,.085]){
 ellipsoid(torso,new THREE.Vector3(.032,.025,.014),new THREE.Vector3(x,.695,-.196),mat('#f3f5e9'),8);
 ellipsoid(torso,new THREE.Vector3(.014,.019,.009),new THREE.Vector3(x,.695,-.211),mat('#172b3b'),8);
}
ellipsoid(torso,new THREE.Vector3(.045,.012,.018),new THREE.Vector3(0,.59,-.205),mat('#263e53'),8);
// Chest panel seams, small yellow insignia.
for(let y=-.12;y<=.18;y+=.075){
 const stripe=box(torso,new THREE.Vector3(.43,.012,.012),new THREE.Vector3(0,y,-.235),seam,false);
 stripe.rotation.z=.015;
}
ellipsoid(torso,new THREE.Vector3(.055,.045,.018),new THREE.Vector3(.205,.245,-.205),gold,10);
ellipsoid(torso,new THREE.Vector3(.025,.02,.012),new THREE.Vector3(.205,.245,-.225),suit,8);
// Orange shoulder harness straps over the suit.
for(const side of [-1,1]){
 const strap=box(torso,new THREE.Vector3(.105,.36,.055),new THREE.Vector3(side*.255,.265,-.115),orange);
 strap.rotation.z=side*-.22;
 const shoulder=ellipsoid(torso,new THREE.Vector3(.15,.13,.16),new THREE.Vector3(side*.39,.29,0),blue,10);
}
// Utility: tapered articulated limb with independently animated upper/lower sections.
const arms:THREE.Group[]=[]; const legs:THREE.Group[]=[];
function limb(parent:THREE.Object3D, upperLen:number, lowerLen:number, width:number, material:THREE.Material, x:number, y:number, isArm:boolean){
 const pivot=new THREE.Group();pivot.position.set(x,y,0);parent.add(pivot);
 if(isArm){
   ellipsoid(pivot,new THREE.Vector3(width*1.25,upperLen*.56,width*1.05),new THREE.Vector3(0,-upperLen*.36,0),blue,10);
   cylinder(pivot,width*.83,width*.72,upperLen*.68,new THREE.Vector3(0,-upperLen*.34,0),blue);
 } else {
   cylinder(pivot,width*.88,width,upperLen,new THREE.Vector3(0,-upperLen/2,0),material);
   ellipsoid(pivot,new THREE.Vector3(width*.98,upperLen*.52,width*.9),new THREE.Vector3(0,-upperLen*.48,0),material,10);
 }
 const joint=new THREE.Group();joint.position.y=-upperLen;pivot.add(joint);
 ellipsoid(joint,new THREE.Vector3(width*.72,width*.72,width*.72),new THREE.Vector3(0,0,0),blue,8);
 if(isArm){
   // Exposed blue elbow and metallic forearm bracer.
   cylinder(joint,width*.62,width*.48,lowerLen*.86,new THREE.Vector3(0,-lowerLen*.48,0),silver);
   ellipsoid(joint,new THREE.Vector3(width*.66,lowerLen*.47,width*.62),new THREE.Vector3(0,-lowerLen*.5,0),silver,10);
   cylinder(joint,width*.68,width*.68,.055,new THREE.Vector3(0,-lowerLen*.08,0),silverDark);
   cylinder(joint,width*.52,width*.52,.06,new THREE.Vector3(0,-lowerLen*.88,0),silverDark);
   const fist=ellipsoid(joint,new THREE.Vector3(.105,.095,.09),new THREE.Vector3(0,-lowerLen-.09,-.015),blue,10);
   // Thumb gives the hand a readable silhouette.
   ellipsoid(joint,new THREE.Vector3(.035,.06,.035),new THREE.Vector3(.075,-lowerLen-.06,-.035),blue,8);
 } else {
   cylinder(joint,width*.95,width*.82,lowerLen*.9,new THREE.Vector3(0,-lowerLen*.45,0),material);
   ellipsoid(joint,new THREE.Vector3(width*.86,lowerLen*.48,width*.86),new THREE.Vector3(0,-lowerLen*.48,0),material,10);
   // Tall black boot and orange protective cuff.
   const bootTop=-lowerLen*.78;
   cylinder(joint,width*.92,width*.78,.34,new THREE.Vector3(0,bootTop-.17,.015),bootMat);
   ellipsoid(joint,new THREE.Vector3(.125,.22,.15),new THREE.Vector3(0,bootTop-.24,.055),bootMat,10);
   ellipsoid(joint,new THREE.Vector3(.16,.075,.19),new THREE.Vector3(0,-lowerLen-.045,-.005),bootMat,10);
   const cuff=cylinder(joint,width*.94,width*.94,.105,new THREE.Vector3(0,-.045,0),orange);
   cuff.position.y=-.045;
   cylinder(joint,width*.91,width*.91,.035,new THREE.Vector3(0,-.105,0),gold);
 }
 return {pivot,joint};
}
const lA=limb(torso,.42,.42,.12,blue,-.39,.30,true);
const rA=limb(torso,.42,.42,.12,blue,.39,.30,true);
arms.push(lA.pivot,rA.pivot);
// Bent-out elbows and forearms angled inward toward the utility belt, like the reference pose.
lA.pivot.rotation.z=.68; rA.pivot.rotation.z=-.68;
lA.joint.rotation.z=-1.05; rA.joint.rotation.z=1.05;
const lL=limb(player,.47,.47,.145,suit,-.17,.96,false);
const rL=limb(player,.47,.47,.145,suit,.17,.96,false);
legs.push(lL.pivot,rL.pivot);
// Belt with segmented orange-brown webbing, pouches and a prominent gold circular buckle.
const beltY=.66;
const belt=box(torso,new THREE.Vector3(.53,.105,.34),new THREE.Vector3(0,beltY,-.005),black);
for(const side of [-1,1]){
 box(torso,new THREE.Vector3(.12,.13,.13),new THREE.Vector3(side*.245,beltY,-.025),orange);
 box(torso,new THREE.Vector3(.075,.12,.12),new THREE.Vector3(side*.31,beltY,-.02),silverDark);
 box(torso,new THREE.Vector3(.095,.12,.12),new THREE.Vector3(side*.17,beltY,-.035),suitLight);
}
ellipsoid(torso,new THREE.Vector3(.105,.105,.035),new THREE.Vector3(0,beltY,-.19),gold,12);
ellipsoid(torso,new THREE.Vector3(.07,.07,.018),new THREE.Vector3(0,beltY,-.22),orange,12);
const outlineMat=()=>new THREE.MeshBasicMaterial({color:'#10242b',side:THREE.BackSide});
function addOutline(root:THREE.Object3D){
 const meshes:THREE.Mesh[]=[];root.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry)meshes.push(o)});
 for(const o of meshes){const outline=new THREE.Mesh(o.geometry,outlineMat());outline.scale.setScalar(1.045);outline.renderOrder=1;o.add(outline)}
}
addOutline(player);
player.position.set(0,0,2.4);

// Training dummy
const dummy=new THREE.Group();dummy.position.set(0,0,-3.3);scene.add(dummy);
const dummyMat=mat('#e1b45e'), dummyDark=mat('#775c42');
cylinder(dummy,.17,.22,1.1,new THREE.Vector3(0,.55,0),dummyMat);
const dHead=new THREE.Mesh(new THREE.SphereGeometry(.23,10,8),dummyMat);dHead.position.y=1.25;dHead.castShadow=true;dummy.add(dHead);
box(dummy,new THREE.Vector3(.75,.12,.22),new THREE.Vector3(0,.85,0),dummyDark);
const dummyRing=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,24),mat('#d65d3e'));dummyRing.rotation.x=Math.PI/2;dummyRing.position.y=.04;dummy.add(dummyRing);
addOutline(dummy);

type Action='IDLE'|'WALK'|'RUN'|'JUMP'|'FALL'|'LAND'|'CROUCH'|'CROUCH WALK'|'PUNCH'|'HIT'|'RECOVERY';
let action:Action='IDLE', started=false, paused=false, crouch=false, vertical=0, grounded=true, coyote=.12, jumpHeld=0, attackTime=0, combo=0, comboWindow=0, hitFlash=0, landTime=0;
const keys=new Set<string>(), velocity=new THREE.Vector3(), wish=new THREE.Vector3();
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
canvas.addEventListener('click',()=>{if(started&&!paused)canvas.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===canvas});
document.addEventListener('mousemove',e=>{if(pointerLocked&&!paused){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0015,-.65,.3)}});
canvas.addEventListener('mousedown',e=>{if(e.button===0)doAttack()});
const bindHold=(id:string,down:()=>void,up?:()=>void)=>{const el=document.querySelector<HTMLElement>(id)!;el.addEventListener('pointerdown',e=>{e.preventDefault();down()});if(up){el.addEventListener('pointerup',up);el.addEventListener('pointerleave',up)}};
bindHold('#mobile-jump',doJump);bindHold('#mobile-hit',doAttack);bindHold('#mobile-crouch',()=>doCrouch(true),()=>doCrouch(false));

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
 const inputX=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
 const inputZ=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
 forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
 wish.set(0,0,0).addScaledVector(right,inputX).addScaledVector(forward,inputZ);
 if(wish.lengthSq()>1)wish.normalize();
 const maxSpeed=crouch?1.45:(keys.has('ControlLeft')||keys.has('ControlRight')?5.0:3.25);
 const target=wish.multiplyScalar(maxSpeed);
 const accel=grounded?14:5;
 velocity.x=THREE.MathUtils.damp(velocity.x,target.x,accel,dt);
 velocity.z=THREE.MathUtils.damp(velocity.z,target.z,accel,dt);
 player.position.x=THREE.MathUtils.clamp(player.position.x+velocity.x*dt,-HALF+.42,HALF-.42);
 player.position.z=THREE.MathUtils.clamp(player.position.z+velocity.z*dt,-HALF+.42,HALF-.42);
 if(grounded)coyote=.12;else coyote-=dt;
 if(!grounded){vertical-=(keys.has('Space')?15:23)*dt;player.position.y+=vertical*dt;if(player.position.y<=0){player.position.y=0;vertical=0;grounded=true;landTime=.18;setAction('LAND')}}
 if(attackTime>0){attackTime-=dt;if(attackTime<.28&&attackTime+dt>=.28){const d=player.position.distanceTo(dummy.position);const facing=new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);const toDummy=dummy.position.clone().sub(player.position).setY(0).normalize();if(d<1.65&&facing.dot(toDummy)>.25){hitFlash=.24;dummy.rotation.x=-.3;setTimeout(()=>dummy.rotation.x=0,160)}}if(attackTime<=0){attackTime=0;setAction('RECOVERY')}}
 if(comboWindow>0)comboWindow-=dt;else if(combo!==0){combo=0;comboEl.textContent='00'}
 if(hitFlash>0)hitFlash-=dt;
 if(landTime>0)landTime-=dt;
 const speed=Math.hypot(velocity.x,velocity.z);
 if(attackTime<=0){if(!grounded)setAction(vertical>0?'JUMP':'FALL');else if(landTime>0)setAction('LAND');else if(crouch)setAction(speed>.12?'CROUCH WALK':'CROUCH');else setAction(speed>.12?(maxSpeed>4?'RUN':'WALK'):'IDLE')}
 if(speed>.12){const face=Math.atan2(-velocity.x,-velocity.z);player.rotation.y += Math.atan2(Math.sin(face-player.rotation.y),Math.cos(face-player.rotation.y))*(1-Math.exp(-12*dt))}
 animateCharacter(dt,speed);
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