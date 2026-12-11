/* Shared core of the cel look (no imports from other kit files, so World/Sets can use it without cycles). */
import React from 'react';
import * as THREE from 'three';

export const INK = '#22201f';
export const CelCtx = React.createContext(false);

/* ---------- materials ---------- */
let _grad: THREE.DataTexture | null = null;
/** 4-band light ramp: deep shade, shade, lit, highlight. */
export const toonGrad = () => {
  if (_grad) return _grad;
  const d = new Uint8Array([70, 70, 70, 255, 140, 140, 140, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true;
  return _grad;
};

const _ink = new Map<string, THREE.ShaderMaterial>();
/** Outline material: pushes the back faces out along the normal by a constant on-screen width. */
export const inkMat = (w = 0.0045, color = INK) => {
  const key = w + color;
  let m = _ink.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: {w: {value: w}, c: {value: new THREE.Color(color)}},
      vertexShader: `uniform float w;
        #include <common>
        #include <skinning_pars_vertex>
        void main(){
          #include <skinbase_vertex>
          #include <begin_vertex>
          #include <skinning_vertex>
          vec3 objectNormal = normal;
          #include <skinnormal_vertex>
          vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
          vec3 n = normalize(normalMatrix * objectNormal);
          mv.xyz += n * w * max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide,
    });
    _ink.set(key, m);
  }
  return m;
};

