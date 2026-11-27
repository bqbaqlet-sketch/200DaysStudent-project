const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');

const folder = path.resolve(__dirname, '../assets/characters/bogdan');
const glb = fs.readFileSync(path.join(folder, 'source/UAL1_Standard_RM.glb'));
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength));
const binary = glb.subarray(28 + jsonLength);
const nodes = gltf.nodes.map(data => {
 const bone = new THREE.Bone();
 bone.name = data.name;
 bone.position.fromArray(data.translation ?? [0, 0, 0]);
 bone.quaternion.fromArray(data.rotation ?? [0, 0, 0, 1]);
 bone.scale.fromArray(data.scale ?? [1, 1, 1]);
 return bone;
});
gltf.nodes.forEach((node, index) => node.children?.forEach(child => nodes[index].add(nodes[child])));
const rig = new THREE.Group();
gltf.scenes[gltf.scene ?? 0].nodes.forEach(index => rig.add(nodes[index]));
const byName = Object.fromEntries(nodes.map(node => [node.name, node]));
const rest = nodes.map(node => [node.position.clone(), node.quaternion.clone(), node.scale.clone()]);

function accessor(index) {
 const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
 const size = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
 if (a.componentType !== 5126 || !size || view.byteStride) throw Error('Unexpected Quaternius animation data');
 return new Float32Array(binary.buffer, binary.byteOffset + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * size);
}

function loadClip(name) {
 const clip = gltf.animations.find(item => item.name === name);
 if (!clip) throw Error('Missing clip ' + name);
 const tracks = clip.channels.map(({ target, sampler }) => {
  const spec = clip.samplers[sampler];
  const times = accessor(spec.input), data = accessor(spec.output);
  const Track = target.path === 'rotation' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
  const track = new Track(target.path, times, data);
  return { node: nodes[target.node], prop: { translation: 'position', rotation: 'quaternion', scale: 'scale' }[target.path], duration: times.at(-1), sample: track.createInterpolant() };
 });
 return { duration: Math.max(...tracks.map(track => track.duration)), sample(time) {
  nodes.forEach((node, index) => {
   const [position, rotation, scale] = rest[index];
   node.position.copy(position);
   node.quaternion.copy(rotation);
   node.scale.copy(scale);
  });
  for (const track of tracks) track.node[track.prop].fromArray(track.sample.evaluate(time));
  rig.updateMatrixWorld(true);
 } };
}

const walkName = 'Walk_Loop', sitName = 'Sitting_Idle_Loop';
const walk = loadClip(walkName), sit = loadClip(sitName), tPose = loadClip('A_TPose');
const worldPosition = name => byName[name].getWorldPosition(new THREE.Vector3());
const worldRotation = name => byName[name].getWorldQuaternion(new THREE.Quaternion());
walk.sample(0);
const start = worldPosition('root');
walk.sample(walk.duration);
const displacement = worldPosition('root').sub(start);
const stride = Math.hypot(displacement.x, displacement.z);
if (stride < .8 || stride > 2) throw Error('Invalid source stride');
const facing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(displacement.x, displacement.z));
const position = name => worldPosition(name).applyQuaternion(facing);
const rotation = name => worldRotation(name).premultiply(facing);
const relative = (parent, child) => parent.clone().invert().multiply(child);
const sides = ['l', 'r'];
tPose.sample(0);
sides.sort((a, b) => position('foot_' + a).x - position('foot_' + b).x);
const binds = ['pelvis', 'spine_03', 'Head', ...sides.map(side => 'foot_' + side)];
const bind = Object.fromEntries(binds.map(name => [name, rotation(name)]));
const torsoBind = relative(bind.pelvis, bind.spine_03), headBind = relative(bind.spine_03, bind.Head);
const length = (upper, lower) => byName[upper].position.length() + byName[lower].position.length();
const reference = sides.map(side => ({
 footMin: Infinity,
 footX: position('foot_' + side).x,
 footZ: 0,
 thighY: position('thigh_' + side).y - position('pelvis').y,
 legLength: length('calf_' + side, 'foot_' + side),
 armLength: length('lowerarm_' + side, 'hand_' + side)
}));
const frames = 64, records = [];
const baseX = start.clone().applyQuaternion(facing).x;
for (let f = 0; f <= frames; f++) {
 walk.sample(walk.duration * f / frames);
 const offset = start.clone().addScaledVector(displacement, f / frames).applyQuaternion(facing);
 const hip = position('pelvis'), pelvis = rotation('pelvis'), torso = rotation('spine_03');
 hip.x -= baseX;
 records.push(...hip.toArray(), ...pelvis.clone().multiply(bind.pelvis.clone().invert()).toArray(),
  ...relative(pelvis, torso).multiply(torsoBind.clone().invert()).toArray(),
  ...relative(torso, rotation('Head')).multiply(headBind.clone().invert()).toArray());
 sides.forEach((side, index) => {
  const name = 'foot_' + side, foot = position(name).sub(offset), ref = reference[index];
  records.push(...foot.toArray(), ...rotation(name).multiply(bind[name].clone().invert()).toArray());
  ref.footMin = Math.min(ref.footMin, foot.y);
  ref.footZ += foot.z / (frames + 1);
 });
 for (const side of sides) records.push(...position('hand_' + side).sub(position('upperarm_' + side)).toArray());
}

// Transfer the seated clip's breathing and head motion around its own first
// frame. Classroom IK keeps hands and feet on the desk/floor for every frame.
sit.sample(0);
const seatedTorso = relative(rotation('pelvis'), rotation('spine_03'));
const seatedHead = relative(rotation('spine_03'), rotation('Head'));
const seated = [];
for (let f = 0; f <= frames; f++) {
 sit.sample(sit.duration * f / frames);
 const torso = rotation('spine_03');
 const upper = new THREE.Euler().setFromQuaternion(relative(rotation('pelvis'), torso).multiply(seatedTorso.clone().invert()));
 const head = new THREE.Euler().setFromQuaternion(relative(torso, rotation('Head')).multiply(seatedHead.clone().invert()));
 seated.push([upper.x, upper.y, upper.z, head.x, head.y].map(angle => Number(angle.toFixed(6))));
}

if (records.length !== (frames + 1) * 35 || !records.every(Number.isFinite)) throw Error('Invalid retargeting samples');
const samples = Buffer.from(Float32Array.from(records).buffer).toString('base64');
fs.writeFileSync(path.join(folder, 'motion.json'), JSON.stringify({
 source: 'https://quaternius.com/packs/universalanimationlibrary.html',
 walk: { sourceClip: walkName, duration: walk.duration, stride, frames, channels: 35, reference, samples },
 seated: { sourceClip: sitName, duration: sit.duration, samples: seated }
}));
console.log(JSON.stringify({ walk: walkName, stride, reference, seated: sitName }));
