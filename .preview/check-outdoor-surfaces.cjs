const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),THREE=require('three');
const scene=new THREE.Scene(),grey=new THREE.MeshStandardMaterial({color:0x999999}),green=new THREE.MeshStandardMaterial({color:0x337722});
function box(w,h,d,x,y,z,mat=grey){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);scene.add(mesh);return mesh;}
box(10,.1,10,0,.05,0);box(.4,.08,.4,1,.14,0);box(1.8,.15,.4,2,.45,0);box(1,.02,1,0,.10,2,green);box(.3,.04,.3,0,.15,2);
const cover=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.04,24),grey);cover.position.set(-1,.13,0);scene.add(cover);
const slope=new THREE.Mesh(new THREE.PlaneGeometry(2,2),grey);slope.rotation.x=-Math.PI/2+.08;slope.position.set(-2,.19,2);scene.add(slope);
const diagonal=box(1,.02,1,2,.21,2);diagonal.rotation.y=Math.PI/4;
const world={scene,walkGroundAt:()=>0,seasonalMaterials:{grass:[green]}},ctx={THREE};vm.createContext(ctx);vm.runInContext(fs.readFileSync('assets/world/outdoor-surfaces.js','utf8'),ctx);const sampler=ctx.createOutdoorSurfaceSampler(world,'home'),close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);
close(sampler.sample(1,0).height,.18);close(sampler.sample(-1,0).height,.15);close(sampler.sample(2,0).height,.1);close(sampler.sample(0,2).height,.17);assert.equal(sampler.sample(0,2).grass,false);assert.equal(sampler.sample(.4,2).grass,true);close(sampler.sample(2.6,2.6).height,.1);close(sampler.sample(-2,2).height,.19);close(sampler.sample(-2,2.5).height,.19-Math.tan(.08)*.5);
console.log('PASS exact thin tiles, manhole cover, slopes, rotated paving, grass and furniture exclusion');
