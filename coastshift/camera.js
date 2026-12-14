// Coastal light. Textures are deterministic; never consume the game's simulation RNG.
const coastLook13 = (() => {
  const sunPoint = V(), extent = new T.Vector2();
  const uniforms = {
    plate: { value: null }, depthMap: { value: null }, texel: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2() }, flare: { value: V() },
    evening: { value: 0 }, nightfall: { value: 0 }, rain: { value: 0 },
    interior: { value: 0 }, adapt: { value: 1 }, roadWater: { value: 0 },
    roadNoise: { value: stainMap }, eyeWorld: { value: V() },
    clipToWorld: { value: new T.Matrix4() }, worldToClip: { value: new T.Matrix4() }
  };
  const screen = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `/* COAST FILM */`
  });
  const triangle = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  triangle.frustumCulled = false;
  screen.add(triangle);
  let target = null, room = null, transition = 0;

  function noiseVolume() {
    const data = new Uint8Array(256 * 256 * 4);
    let state = 71903;
    for (let i = 0; i < data.length; i += 4) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      data[i] = state >>> 24;
      data[i + 3] = 255;
    }
    // Each green texel is the next Z slice of its red neighbour, including wrap.
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      data[(y * 256 + x) * 4 + 1] = data[(((y + 17) & 255) * 256 + ((x + 37) & 255)) * 4];
    }
    const noise = new T.DataTexture(data, 256, 256);
    noise.wrapS = noise.wrapT = T.RepeatWrapping;
    noise.magFilter = noise.minFilter = T.LinearFilter;
    noise.needsUpdate = true;
    return noise;
  }

  // One texel per metre: height, contact shade, overhead cover. The layout matches
  // the collision world and is built once, not by scanning buildings every frame.
  function streets() {
    const t = canvasTex(1024, 1536, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.translate(512, 960);
      g.globalCompositeOperation = 'lighter';
      for (const o of obstacles) {
        const {x, z, w, d, h} = o;
        if (h < .48 || w > 110 || d > 120) continue;
        const tree = w < .72 && d < .72 && h > 2.7 && h < 7.8;
        if (tree) {
          g.fillStyle = 'rgb(12,0,0)';
          g.beginPath(); g.ellipse(x,z,2.45,2.09,x,0,TAU); g.fill();
        } else {
          g.fillStyle = `rgb(${Math.round(255 * sat(h / 146))},0,0)`;
          g.fillRect(x-w/2,z-d/2,w,d);
        }
        const r = w < 1 ? 1.42 : min(3, d * .57);
        for (let n = 3; n > 0; n--) {
          const margin = r*n/3;
          g.fillStyle = ['','#007800','#004300','#002400'][n];
          g.fillRect(x-w/2-margin,z-d/2-margin,w+2*margin,d+2*margin);
        }
      }
      g.fillStyle = '#0000e9';
      for (const [x, z, length, width] of coastCover13) g.fillRect(x-length/2,z-width/2,length,width);
    });
    t.colorSpace = T.NoColorSpace;
    return t;
  }

  function boot() {
    skyVars.coastNoise = {value: noiseVolume()};
    mirrorUniforms.coastAtlas = {value: streets()};
    mirrorUniforms.lowShadow = {value: 0};
    // The water and road share one reflection buffer, never two full passes.
    Object.assign(water.material.uniforms, {
      bayStrength:{value:0}, bayProjection:{value:mirrorMatrix}, bayCapture:{value:reflectTarget.texture}
    });
  }
  function startView() {
    mirrorUniforms.lowShadow.value = conserve ? 1 : 0;
    mirrorUniforms.uStrength.value = 0;
    skyVars.bayStrength.value = 0;
  }

  function buffer(w, h) {
    const samples = !lightweight && !conserve && w*h <= 3100000 ? min(2, renderer.capabilities.maxSamples) : 0;
    if (target && target.samples !== samples) {target.dispose();target=null;}
    if (!target) {
      target = new T.WebGLRenderTarget(w,h,{
        colorSpace:T.SRGBColorSpace, depthBuffer:true, stencilBuffer:false, samples,
        depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
        minFilter:T.LinearFilter, magFilter:T.LinearFilter
      });
    } else if (target.width !== w || target.height !== h) target.setSize(w,h);
    uniforms.plate.value = target.texture;
    uniforms.depthMap.value = target.depthTexture;
    uniforms.texel.value.set(1/w,1/h);
  }

  function draw(space, lens) {
    // Do not tone map an off-screen pass (shop doorway, dashboard mirror, etc.) twice.
    if (renderer.getRenderTarget() || !renderer.capabilities.isWebGL2 || !after9.read().film) {
      return renderer.render(space,lens);
    }
    renderer.getDrawingBufferSize(extent);
    if (!extent.x || !extent.y) return;
    buffer(extent.x,extent.y);
    const indoor = space !== scene;
    if (room !== indoor) {
      transition = room === null ? -100 : artTime;
      room = indoor;
    }
    const f = clamp(artTime-transition,0,1);
    uniforms.adapt.value = 1+(indoor ? -.13 : .18)*(1-night*.74)*(1-ease(0,.77,f));
    uniforms.interior.value = indoor ? 1 : 0;
    uniforms.nightfall.value = night;
    uniforms.evening.value = (1-night)*(1-ease(.11,.57,sunY));
    uniforms.rain.value = rainStrength;
    uniforms.clipRange.value.set(lens.near,lens.far);
    const roadWater = !indoor && lightweight && !tide.active() && !air.active() &&
      !riviera.bay12.active() && lens.position.y < 16 && lens.position.y > .25 ? wetness : 0;
    uniforms.roadWater.value = roadWater;
    if (roadWater > .04 || (!indoor && sunY > .003)) lens.updateMatrixWorld();
    if (roadWater > .04) {
      uniforms.eyeWorld.value.copy(lens.position);
      uniforms.worldToClip.value.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
      uniforms.clipToWorld.value.copy(uniforms.worldToClip.value).invert();
    }
    const flare = uniforms.flare.value;
    flare.set(0,0,0);
    if (!indoor && sunY > .003 && rainStrength < .88) {
      sunPoint.copy(skyVars.uSun.value).multiplyScalar(500).add(lens.position).project(lens);
      const border=max(abs(sunPoint.x),abs(sunPoint.y));
      if (border < 1 && sunPoint.z < 1 && sunPoint.z > 0) {
        flare.set(sunPoint.x*.5+.5, sunPoint.y*.5+.5, (1-ease(.82,1,border))*(1-rainStrength));
      }
    }
    try {
      renderer.setRenderTarget(target);
      renderer.render(space,lens);
    } finally {
      renderer.setRenderTarget(null);
    }
    renderer.render(screen,eye);
  }
  return {boot,draw,startView};
})();
