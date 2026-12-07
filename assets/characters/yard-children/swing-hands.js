// Measurements in metres in the boy's 1.7 m reference mesh. Both palms share
// the same landmarks when reflected in X. The thumb branches towards positive Z.
const SWING_PALM = {knuckleX: .655, undersideY: 1.203, neutralY: 1.218, middleZ: -.022};
const SWING_CHAIN_RADIUS = .012;
// Valleys between the four fingertips, measured across the open hand.
const SWING_FINGER_GAPS = [-.050, -.025, .002];

function createYardChainHands(open, asset) {
 const scale = asset.height / asset.referenceHeight;
 const rodRadius = SWING_CHAIN_RADIUS / scale;
 const axisY = SWING_PALM.undersideY - rodRadius;
 const radiusAtNeutralSkin = SWING_PALM.neutralY - axisY;
 const shaped = open.clone();
 const rest = open.attributes.position;
 const position = shaped.attributes.position;
 const bindNormal = open.attributes.normal;
 const normal = new THREE.Float32BufferAttribute(
  Float32Array.from(bindNormal.array, n => bindNormal.normalized ? n / 127 : n), 3
 );
 shaped.setAttribute('normal', normal);
 const smooth = THREE.MathUtils.smoothstep;
 const frames = ['L', 'R'].map((name, index) => {
  const sign = index === 0 ? -1 : 1;
  const wrist = new THREE.Vector3(...asset.joints.find(j => j[0] === 'hand' + name)[2]);
  const center = new THREE.Vector3(sign * SWING_PALM.knuckleX, axisY, SWING_PALM.middleZ).sub(wrist);
  const frame = handPalmFrame(sign, 0);
  const basis = new THREE.Matrix4().makeBasis(frame.forward, frame.normal, frame.width.clone().multiplyScalar(sign));
  return {name, sign, center, inverseBind: new THREE.Quaternion().setFromRotationMatrix(basis).invert()};
 });

 // A cylindrical grip uses the thumb to oppose the other fingers. Rotate its
 // two segments from the measured web and knuckle, preserving their lengths.
 const thumbBase = new THREE.Vector3(.606, 1.210, .020);
 const thumbJoint = new THREE.Vector3(.629, 1.199, .045);
 const thumbTip = new THREE.Vector3(.653, 1.192, .066);
 const first = thumbJoint.clone().sub(thumbBase);
 const second = thumbTip.clone().sub(thumbJoint);
 const aimedFirst = new THREE.Vector3(.010, -.024, .025).normalize();
 const firstTurn = new THREE.Quaternion().setFromUnitVectors(first.clone().normalize(), aimedFirst);
 const closedJoint = thumbBase.clone().addScaledVector(aimedFirst, first.length());
 const thumbPad = new THREE.Vector3(SWING_PALM.knuckleX - rodRadius - .005, axisY - .008, .021);
 const aimedSecond = thumbPad.sub(closedJoint).normalize().applyQuaternion(firstTurn.clone().invert());
 const secondTurn = new THREE.Quaternion().setFromUnitVectors(second.clone().normalize(), aimedSecond);
 const thumbDirection = second.clone().normalize();

 const vertices = [[], []];
 for (let i = 0; i < rest.count; i++) {
  const sign = Math.sign(rest.getX(i));
  const p = new THREE.Vector3(Math.abs(rest.getX(i)), rest.getY(i), rest.getZ(i));
  if (p.x < thumbBase.x - .025) continue;
  const thumb = smooth(p.z, .016, .038) * smooth(p.x, .58, .605) * (1 - smooth(p.x, .667, .69));
  if (!thumb && p.x <= SWING_PALM.knuckleX) continue;
  const n = new THREE.Vector3(normal.getX(i) * sign, normal.getY(i), normal.getZ(i));
  const distal = smooth(p.clone().sub(thumbJoint).dot(thumbDirection), -.010, .010);
  // The imported fingers share skin up to their tips. Round their dorsal
  // edges as they flex, keeping the contact pads and the original UVs intact.
  let groove = 0, slopeZ = 0;
  const width = .0048, depth = .006;
  for (const gap of SWING_FINGER_GAPS) {
   const dz = (p.z - gap) / width;
   const dip = depth * Math.exp(-.5 * dz * dz);
   groove -= dip;
   slopeZ += dip * dz / width;
  }
  const along = THREE.MathUtils.clamp((p.x - .658) / .042, 0, 1);
  const dorsal = smooth(n.y, .05, .55);
  const weight = smooth(along, 0, 1) * dorsal;
  const slopeX = groove * dorsal * 6 * along * (1 - along) / .042;
  const lead = .42 * (1 - 2 * smooth(p.z, -.060, .014));
  vertices[sign < 0 ? 0 : 1].push({i, p, n, thumb, distal, lead,
   inset: groove * weight, slopeX, slopeZ: slopeZ * weight});
 }
 const last = [[], []];
 const p = new THREE.Vector3(), n = new THREE.Vector3();
 const proximal = new THREE.Quaternion(), distal = new THREE.Quaternion();
 function poseHand(index, fingerCurl, thumbCurl) {
  if (last[index][0] === fingerCurl && last[index][1] === thumbCurl) return;
  last[index] = [fingerCurl, thumbCurl];
  const {sign} = frames[index];
  for (const v of vertices[index]) {
   p.copy(v.p);
   n.copy(v.n);
   if (v.thumb > 0) {
    const t = thumbCurl * v.thumb;
    proximal.identity().slerp(firstTurn, t);
    distal.identity().slerp(secondTurn, t * v.distal);
    p.sub(thumbJoint).applyQuaternion(distal).add(thumbJoint)
     .sub(thumbBase).applyQuaternion(proximal).add(thumbBase);
    n.applyQuaternion(distal).applyQuaternion(proximal);
   } else if (fingerCurl > .0001) {
    // Bend around an arc, also for partial closure. A linear mix of the open
    // and closed tips would cut straight through the chain during boarding.
    // The shorter fingers start to close first. All reach the same cylinder.
    const curl = fingerCurl + v.lead * fingerCurl * (1 - fingerCurl);
    p.y += v.inset * curl;
    n.x -= n.y * v.slopeX * curl;
    n.z -= n.y * v.slopeZ * curl;
    const radius = radiusAtNeutralSkin / curl;
    const length = p.x - SWING_PALM.knuckleX;
    const angle = Math.min(length / radius, Math.PI);
    const arcRadius = radius + p.y - SWING_PALM.neutralY;
    const tail = Math.max(0, length - Math.PI * radius);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    p.x = SWING_PALM.knuckleX + arcRadius * sin + tail * cos;
    p.y = SWING_PALM.neutralY - radius + arcRadius * cos - tail * sin;
    n.set(n.x * cos + n.y * sin, n.y * cos - n.x * sin, n.z).normalize();
   }
   position.setXYZ(v.i, sign * p.x, p.y, p.z);
   normal.setXYZ(v.i, sign * n.x, n.y, n.z);
  }
  position.needsUpdate = normal.needsUpdate = true;
 }
 return {open, shaped, frames, poseHand};
}

function yardChildHoldChains(child, grips, seated) {
 const {model, chainHands} = child;
 model.mesh.geometry = seated > 0 ? chainHands.shaped : chainHands.open;
 model.root.updateWorldMatrix(true, false);
 const worldToModel = model.root.matrixWorld.clone().invert();
 const {hips, body} = model.names;
 hips.updateMatrix();
 body.updateMatrix();
 const torso = new THREE.Matrix4().multiplyMatrices(hips.matrix, body.matrix);
 const inverseTorso = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(torso)).invert();
 return grips.map((grip, index) => {
  const frame = chainHands.frames[index];
  // Each hand reaches the fixed point before its fingers close. Running the
  // same progression in reverse opens the thumb before the boy pulls away.
  const delay = index * .045;
  const smooth = THREE.MathUtils.smoothstep;
  const reach = smooth(seated, .02 + delay, .52 + delay);
  chainHands.poseHand(index, smooth(seated, .53 + delay, .84 + delay), smooth(seated, .71 + delay, .95 + delay));

  const axis = grip.axis.clone().transformDirection(worldToModel);
  const backOfHand = grip.normal.clone().transformDirection(worldToModel).negate();
  backOfHand.addScaledVector(axis, -backOfHand.dot(axis)).normalize();
  const forward = new THREE.Vector3().crossVectors(backOfHand, axis).multiplyScalar(frame.sign);
  const basis = new THREE.Matrix4().makeBasis(forward, backOfHand, axis.clone().multiplyScalar(frame.sign));
  const orientation = new THREE.Quaternion().setFromRotationMatrix(basis).multiply(frame.inverseBind);
  const wrist = grip.center.clone().applyMatrix4(worldToModel)
   .sub(frame.center.clone().applyQuaternion(orientation)).applyMatrix4(model.root.matrixWorld);
  if (reach > 0) {
   yardChildIK(child, 'arm', frame.name, wrist, reach, new THREE.Vector3(frame.sign * .15, -1, -.32));
   const arm = model.names['arm' + frame.name], elbow = model.names['elbow' + frame.name], hand = model.names['hand' + frame.name];
   const handTurn = arm.quaternion.clone().multiply(elbow.quaternion).invert().multiply(inverseTorso).multiply(orientation);
   hand.quaternion.slerp(handTurn, reach);
   shareWristTwist(elbow, hand, reach * .7);
  }
  return wrist;
 });
}
