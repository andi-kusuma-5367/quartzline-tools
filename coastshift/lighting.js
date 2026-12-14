// The window, reflected in the paint and cast on the street, uses one solar clock.
function coastLight13(h, day) {
  const cloudy = weather === 'Overcast';
  const overcast = cloudy ? .95 : rainStrength * rainStrength;
  if (cloudy) {
    skyVars.uRain.value = .81;
    sunLight.intensity *= .43;
    scene.fog.density *= 1.27;
    amb.color.lerp(tempC.setHex(0xd2e2df),.29);
  }
  const gold = (1 - night) * (1 - day) * (1 - overcast);
  const azimuth = (h - 12.8) * PI / 12;
  const high = max(-.38, sunY);
  skyVars.uSun.value.set(.21 + .48 * cos(azimuth), high * 1.22, -sin(azimuth)).normalize();
  const tint = (dst, hex, f) => dst.lerp(tempC.setHex(hex).convertLinearToSRGB(), f);
  tint(skyVars.uHaze.value, 0xf2cb8a, gold * .65);
  tint(skyVars.uHaze.value, 0xc4d4cf, day * .63 * (1 - overcast));
  tint(skyVars.uMid.value, 0x8298a2, gold * .76);
  tint(skyVars.uMid.value, 0x6b979f, day * .58);
  tint(skyVars.uTop.value, 0x273e5a, gold * .79);
  tint(skyVars.uTop.value, 0x25596e, day * .67);
  tint(skyVars.uHaze.value, 0x233346, night * .73);
  tint(skyVars.uMid.value, 0x131e31, night * .78);
  tint(skyVars.uTop.value, 0x060e1b, night * .87);
  tint(skyVars.uHaze.value, 0xb7c7bb, overcast * .77 * (1 - night));
  tint(skyVars.uMid.value, 0x637b7a, overcast * .79 * (1 - night));
  scene.fog.density *= .87 + .065 * rainStrength;
  scene.fog.color.copy(skyVars.uHaze.value).convertSRGBToLinear();
  amb.groundColor.copy(tempC.setHex(0x68767b)).lerp(col(0x3b4956), night);
  amb.color.lerp(tempC.setHex(0xd0e5ed), .42 + .16 * gold);
  amb.intensity *= .78 + .04 * rainStrength;
  rim.intensity *= .61;
  sunLight.intensity *= 1.11 - .29 * overcast - night * .22;
  sunLight.color.lerp(tempC.setHex(0xffdc93), gold * .49);
}

function coastShadow13(x, z) {
  const sx = Math.round(x / 16) * 16, sz = Math.round(z / 16) * 16;
  const v = skyVars.uSun.value;
  const direction = night > .91 ? V(.31, .47, -.93) : V(v.x, max(.23, v.y), v.z);
  const key = [sx, sz, ...direction.toArray().map(a => Math.round(a * 21))].join(':');
  if (key === shadowKey) return;
  shadowKey = key;
  sunLight.target.position.set(sx, 0, sz);
  sunLight.position.copy(sunLight.target.position).addScaledVector(direction.normalize(), 211);
  sunLight.target.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true;
}
