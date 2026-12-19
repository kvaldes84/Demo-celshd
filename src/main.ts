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

// Character: articulated procedural humanoid with visible limb joints.
const player = new THREE.Group();scene.add(player);
const skin=mat('#e8b88e'), shirt=mat('#e15f43'), pants=mat('#344e50'), dark=mat('#253a38'), shoe=mat('#e9dfc5');
const torso=new THREE.Group();torso.position.y=1.02;player.add(torso);
const body=box(torso,new THREE.Vector3(.58,.68,.32),new THREE.Vector3(0,.02,0),shirt);
const pelvis=box(torso,new THREE.Vector3(.48,.25,.3),new THREE.Vector3(0,-.39,0),pants);
const neck=cylinder(torso,.105,.105,.16,new THREE.Vector3(0,.43,0),skin);
const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),skin);head.position.set(0,.68,0);head.scale.set(.86,1.15,.9);head.castShadow=true;torso.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.235,12,8),dark);hair.position.set(0,.79,-.025);hair.scale.set(.9,.65,.95);hair.castShadow=true;torso.add(hair);
const eyeMat=new THREE.MeshBasicMaterial({color:'#263b37'});
for(const x of [-.085,.085]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,6,6),eyeMat);eye.position.set(x,.69,-.198);torso.add(eye)}
const arms:THREE.Group[]=[];const legs:THREE.Group[]=[];
function limb(parent:THREE.Object3D, upperLen:number, lowerLen:number, width:number, material:THREE.Material, x:number, y:number, isArm:boolean){
 const pivot=new THREE.Group();pivot.position.set(x,y,0);parent.add(pivot);
 cylinder(pivot,width*.72,width,upperLen,new THREE.Vector3(0,-upperLen/2,0),material);
 const joint=new THREE.Group();joint.position.y=-upperLen; pivot.add(joint);
 const ball=new THREE.Mesh(new THREE.SphereGeometry(width*.72,8,8),skin);joint.add(ball);
 cylinder(joint,width*.58,width*.62,lowerLen,new THREE.Vector3(0,-lowerLen/2,0),material);
 if(isArm){const fist=new THREE.Mesh(new THREE.SphereGeometry(.105,8,8),skin);fist.position.set(0,-lowerLen,0.015);fist.castShadow=true;joint.add(fist)}
 else {box(joint,new THREE.Vector3(.22,.12,.34),new THREE.Vector3(0,-lowerLen-.05,.075),shoe)}
 return {pivot,joint};
}
const lA=limb(torso,.39,.39,.105,shirt,-.38,.29,true),rA=limb(torso,.39,.39,.105,shirt,.38,.29,true);
arms.push(lA.pivot,rA.pivot);
const lL=limb(player,.43,.43,.14,pants,-.16,.97,false),rL=limb(player,.43,.43,.14,pants,.16,.97,false);
legs.push(lL.pivot,rL.pivot);
const outlineMat=(scale:number)=>new THREE.MeshBasicMaterial({color:'#172b29',side:THREE.BackSide});
function addOutline(root:THREE.Object3D){
 const meshes:THREE.Mesh[]=[];
 root.traverse(o=>{if(o instanceof THREE.Mesh && o.geometry)meshes.push(o)});
 for(const o of meshes){const outline=new THREE.Mesh(o.geometry,outlineMat(1.035));outline.position.set(0,0,0);outline.quaternion.identity();outline.scale.setScalar(1.035);outline.renderOrder=1;o.add(outline)}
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