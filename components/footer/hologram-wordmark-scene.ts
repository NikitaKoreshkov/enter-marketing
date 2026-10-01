import * as THREE from "three/webgpu";
import {
  MeshSurfaceSampler,
  SVGLoader,
} from "three/examples/jsm/Addons.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import {
  Fn,
  abs,
  attribute,
  clamp,
  cos,
  dot,
  float,
  instanceIndex,
  min,
  mix,
  mx_fractal_noise_vec3,
  mx_noise_float,
  normalize,
  normalLocal,
  pass,
  positionLocal,
  pow,
  sin,
  smoothstep as tslSmoothstep,
  storage,
  time,
  uniform,
  vec3,
} from "three/tsl";

import { getPerfBudget } from "@/lib/perf/deviceTier";

type MountOptions = {
  canvas: HTMLCanvasElement;
  host: HTMLElement;
  logoHost: HTMLElement;
  onReady?: () => void;
};

const SVG_URL = "/luno-logo.svg";
const LOGO_WIDTH = 10;
const WORLD_DEPTH = 0.52;

function particleCountForTier(tier: "low" | "medium" | "high") {
  if (tier === "high") return 42_000;
  if (tier === "medium") return 24_000;
  return 10_000;
}

function sphereSizeForTier(tier: "low" | "medium" | "high") {
  if (tier === "high") return 0.014;
  if (tier === "medium") return 0.016;
  return 0.02;
}

async function sampleLogo(count: number) {
  const data = await new SVGLoader().loadAsync(SVG_URL);
  const geos: THREE.BufferGeometry[] = [];

  for (const path of data.paths) {
    const shapes = SVGLoader.createShapes(path);
    for (const shape of shapes) {
      geos.push(
        new THREE.ExtrudeGeometry(shape, {
          depth: WORLD_DEPTH,
          bevelEnabled: false,
          curveSegments: 4,
        }),
      );
    }
  }

  if (!geos.length) {
    throw new Error("LUNO SVG produced no shapes");
  }

  const merged = mergeGeometries(geos, false);
  geos.forEach((geo) => geo.dispose());
  if (!merged) {
    throw new Error("Failed to merge LUNO logo geometry");
  }

  merged.computeVertexNormals();
  merged.scale(1, -1, 1);
  merged.computeBoundingBox();
  const box = merged.boundingBox;
  if (!box) {
    merged.dispose();
    throw new Error("LUNO logo has no bounds");
  }

  const size = new THREE.Vector3();
  box.getSize(size);
  const xyScale = size.x > 0 ? LOGO_WIDTH / size.x : 1;
  merged.scale(xyScale, xyScale, 1);
  merged.computeBoundingBox();
  const fitted = merged.boundingBox;
  if (fitted) {
    merged.translate(
      -(fitted.min.x + fitted.max.x) / 2,
      -(fitted.min.y + fitted.max.y) / 2,
      -(fitted.min.z + fitted.max.z) / 2,
    );
  }
  merged.computeBoundingBox();
  merged.computeVertexNormals();

  const mesh = new THREE.Mesh(merged);
  const sampler = new MeshSurfaceSampler(mesh).build();
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const pos = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const halfDepth = WORLD_DEPTH * 0.22;

  for (let i = 0; i < count; i += 1) {
    sampler.sample(pos, nrm);
    const facingZ = Math.abs(nrm.z);
    if (facingZ > 0.55) {
      pos.z += (Math.random() * 2 - 1) * halfDepth;
    } else {
      pos.addScaledVector(nrm, -Math.random() * 0.05);
    }
    const b = i * 3;
    positions[b] = pos.x;
    positions[b + 1] = pos.y;
    positions[b + 2] = pos.z;
    normals[b] = nrm.x;
    normals[b + 1] = nrm.y;
    normals[b + 2] = nrm.z;
  }

  const bounds =
    merged.boundingBox?.getSize(new THREE.Vector3()) ??
    new THREE.Vector3(LOGO_WIDTH, 3.5, WORLD_DEPTH);
  merged.dispose();
  return { positions, normals, bounds };
}

export async function mountHologramWordmark({
  canvas,
  host,
  logoHost,
  onReady,
}: MountOptions) {
  const budget = getPerfBudget();
  const particleCount = particleCountForTier(budget.tier);
  const { positions, normals } = await sampleLogo(particleCount);
  const useBloom = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 240);
  const renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  await renderer.init();
  renderer.setClearColor(0x000000, 0);

  const sphereGeo = new THREE.IcosahedronGeometry(1, 0);
  sphereGeo.setAttribute(
    "instancePos",
    new THREE.InstancedBufferAttribute(positions, 3),
  );
  sphereGeo.setAttribute(
    "instanceNormal",
    new THREE.InstancedBufferAttribute(normals, 3),
  );

  const material = new THREE.MeshBasicNodeMaterial();
  const instancedMesh = new THREE.InstancedMesh(
    sphereGeo,
    material,
    particleCount,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < particleCount; i += 1) {
    dummy.updateMatrix();
    instancedMesh.setMatrixAt(i, dummy.matrix);
  }
  instancedMesh.instanceMatrix.needsUpdate = true;
  instancedMesh.visible = false;
  const logoGroup = new THREE.Group();
  logoGroup.add(instancedMesh);
  scene.add(logoGroup);

  const uColor = uniform(new THREE.Color("#b7c6d6"));
  const uGlow = uniform(new THREE.Color("#9dffd4"));
  const uSphereSize = uniform(sphereSizeForTier(budget.tier));
  const uAmbient = uniform(0.1);
  const uWrap = uniform(0.35);
  const uVolume = uniform(0.98);
  const uCore = uniform(0.95);
  const uFloatAmp = uniform(0.012);
  const uNoiseAmp = uniform(0.015);
  const uNoiseScale = uniform(0.9);
  const uNoiseSpeed = uniform(0.08);
  const uNoiseGain = uniform(0.65);
  const uMaskScale = uniform(0.38);
  const uMaskSpeed = uniform(0.02);
  const uMaskContrast = uniform(2.2);
  const uWaveAmp = uniform(0.024);
  const uWaveScale = uniform(1.6);
  const uWaveSpeed = uniform(1.3);
  const uSparkDepth = uniform(0.16);
  const uSparkSpeed = uniform(0.32);
  const uIdleLife = uniform(0);
  const uLight1Pos = uniform(new THREE.Vector3(0.15, 3.9, 0.55));
  const uLight1Color = uniform(new THREE.Color("#ffffff"));
  const uLight1Intensity = uniform(1.55);
  const uLight2Pos = uniform(new THREE.Vector3(-0.1, -3.8, 0.45));
  const uLight2Color = uniform(new THREE.Color("#b8e8d0"));
  const uLight2Intensity = uniform(1.05);
  const uPhysDt = uniform(0);
  const uPusherPos = uniform(new THREE.Vector3());
  const uPusherVel = uniform(new THREE.Vector3());
  const uPusherAxis = uniform(new THREE.Vector3(0, 0, 1));
  const uPusherActive = uniform(0);
  const uPusherRadius = uniform(0.28);
  const uPusherInfluence = uniform(0.38);
  const uPusherFalloff = uniform(2.2);
  const uPusherDepth = uniform(1.6);
  const uPusherRadial = uniform(12);
  const uPusherMove = uniform(7);
  const uPusherFlowBias = uniform(1.15);
  const uPusherSpring = uniform(22);
  const uPusherDamping = uniform(6);
  const uPusherMaxOffset = uniform(0.42);
  const uPusherTurbulence = uniform(12);
  const uPusherTurbScale = uniform(0.9);
  const uPusherTurbSpeed = uniform(0.5);
  const uGlowActive = uniform(3.4);
  const uGlowSensitivity = uniform(2.4);
  const uGlowPow = uniform(2.4);

  const restPosBuf = new THREE.StorageInstancedBufferAttribute(
    positions.slice(),
    3,
  );
  const physOffBuf = new THREE.StorageInstancedBufferAttribute(particleCount, 3);
  const physVelBuf = new THREE.StorageInstancedBufferAttribute(particleCount, 3);
  const physRandArr = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    let x = Math.random() * 2 - 1;
    let y = Math.random() * 2 - 1;
    let z = Math.random() * 2 - 1;
    const len = Math.hypot(x, y, z) || 1;
    const b = i * 3;
    physRandArr[b] = x / len;
    physRandArr[b + 1] = y / len;
    physRandArr[b + 2] = z / len;
  }
  const physRandBuf = new THREE.StorageInstancedBufferAttribute(physRandArr, 3);

  const restPosStorage = storage(restPosBuf, "vec3", particleCount);
  const physOffStorage = storage(physOffBuf, "vec3", particleCount);
  const physVelStorage = storage(physVelBuf, "vec3", particleCount);
  const physRandStorage = storage(physRandBuf, "vec3", particleCount);
  const physOffNode = physOffStorage.toAttribute();

  const computeUpdate = Fn(() => {
    const off = physOffStorage.element(instanceIndex);
    const vel = physVelStorage.element(instanceIndex);
    const rest = restPosStorage.element(instanceIndex);
    const rnd = physRandStorage.element(instanceIndex);
    const eps = float(1e-5);
    const pos = rest.add(off);
    const speed = uPusherVel.length();
    const moveDir = uPusherVel.div(speed.add(eps));
    const toParticle = pos.sub(uPusherPos);
    const axial = dot(toParticle, uPusherAxis);
    const perp = toParticle.sub(uPusherAxis.mul(axial));
    const dPerp = perp.length();
    const dirOut = perp.div(dPerp.add(eps));
    const reach = uPusherRadius.add(uPusherInfluence);
    const perpFall = float(1).sub(tslSmoothstep(uPusherRadius, reach, dPerp));
    const halfDepth = uPusherDepth.mul(float(0.5));
    const axialInfl = float(1).sub(
      tslSmoothstep(halfDepth.mul(float(0.7)), halfDepth, abs(axial)),
    );
    const influence = pow(perpFall, uPusherFalloff).mul(axialInfl);
    const exitDir = normalize(
      dirOut.add(moveDir.mul(uPusherFlowBias)).add(rnd.mul(float(0.3))),
    );
    const mag = influence
      .mul(uPusherRadial)
      .add(influence.mul(speed).mul(uPusherMove));
    const nCoord = pos.mul(uPusherTurbScale).add(
      vec3(
        time.mul(uPusherTurbSpeed),
        time.mul(uPusherTurbSpeed).mul(0.7),
        time.mul(uPusherTurbSpeed).mul(1.3),
      ),
    );
    const turbAmp = uPusherTurbulence
      .mul(influence)
      .mul(clamp(speed.mul(0.3).add(float(0.1)), float(0), float(1)));
    const turbForce = mx_fractal_noise_vec3(nCoord, 2, 2.0, 0.5).mul(turbAmp);
    const pushAccel = exitDir.mul(mag).add(turbForce).mul(uPusherActive);
    const accel = pushAccel
      .sub(off.mul(uPusherSpring))
      .sub(vel.mul(uPusherDamping));
    vel.addAssign(accel.mul(uPhysDt));
    off.addAssign(vel.mul(uPhysDt));
    const offLen = off.length();
    off.mulAssign(min(float(1), uPusherMaxOffset.div(offLen.add(eps))));
  })().compute(particleCount);

  const instNorm = attribute("instanceNormal", "vec3");
  const instPos = attribute("instancePos", "vec3");
  
  // Per-particle phase hash for unique float phases
  const particleHash = mx_noise_float(instPos.mul(12.9898)).mul(6.28318);
  const floatDisp = vec3(
    cos(time.mul(1.3).add(particleHash)).mul(uFloatAmp).mul(0.6),
    sin(time.mul(1.6).add(particleHash)).mul(uFloatAmp),
    sin(time.mul(1.1).add(particleHash.add(1))).mul(uFloatAmp).mul(0.6),
  );

  // Wave ripple along normals - gives breathing effect
  const waveSeed = fract(dot(instPos, vec3(0.1137, 0.2713, 0.4091)));
  const waveA = sin(
    time.mul(uWaveSpeed)
      + dot(instPos, vec3(0.78, 0.55, 0.29)).mul(uWaveScale)
      + waveSeed.mul(6.2831853).mul(0.35)
  );
  const waveB = sin(
    time.mul(uWaveSpeed.mul(0.61))
      - dot(instPos, vec3(-0.42, 0.86, 0.3)).mul(uWaveScale).mul(1.37)
      + particleHash.mul(0.35)
  );
  const waveDisp = instNorm
    .mul(waveA.add(waveB.mul(0.6)).mul(uWaveAmp));

  const maskCoord = instPos.mul(uMaskScale).add(
    vec3(
      time.mul(uMaskSpeed),
      time.mul(uMaskSpeed).mul(0.7),
      time.mul(uMaskSpeed).mul(1.3),
    ),
  );
  const shaped = pow(
    clamp(mx_noise_float(maskCoord).mul(0.5).add(0.5), float(0), float(1)),
    uMaskContrast,
  );
  // Mask floor for always-alive look
  const maskFloor = uIdleLife.mul(float(0.1));
  const mask = maskFloor.add((float(1).sub(maskFloor)).mul(shaped));

  const noiseCoord = instPos.mul(uNoiseScale).add(
    vec3(time.mul(uNoiseSpeed), float(0), time.mul(uNoiseSpeed).mul(0.7)),
  );
  const noiseDisp = mx_fractal_noise_vec3(noiseCoord, 2, 2.0, uNoiseGain)
    .mul(uNoiseAmp)
    .mul(mask);
  const instCenter = instPos.add(floatDisp).add(noiseDisp).add(waveDisp).add(physOffNode);

  material.transparent = false;
  material.depthWrite = true;
  material.positionNode = positionLocal.mul(uSphereSize).add(instCenter);

  // Spark/twinkle effect for additional liveliness
  const sparkSeed = fract(dot(instPos, vec3(0.1137, 0.2713, 0.4091)));
  const sparkTw = fract(time.mul(uSparkSpeed).add(sparkSeed));
  const sparkTri = abs(sparkTw.mul(float(2)).sub(float(1)));
  const sparkTwinkle = (sparkTri.mul(sparkTri).mul(float(3)).sub(float(2)).mul(sparkTri).sub(float(0.5))).mul(uSparkDepth).mul(uIdleLife);

  const lightContrib = (
    lightPos: ReturnType<typeof uniform>,
    lightCol: ReturnType<typeof uniform>,
    lightInt: ReturnType<typeof uniform>,
  ) => {
    const dir = normalize(lightPos.sub(instPos));
    const figW = clamp(
      dot(instNorm, dir).add(uWrap).div(float(1).add(uWrap)),
      float(0),
      float(1),
    );
    const sphW = clamp(
      dot(normalize(normalLocal), dir).add(uWrap).div(float(1).add(uWrap)),
      float(0),
      float(1),
    );
    return lightCol.mul(mix(figW, figW.mul(sphW), uVolume)).mul(lightInt);
  };

  const litColor = lightContrib(uLight1Pos, uLight1Color, uLight1Intensity).add(
    lightContrib(uLight2Pos, uLight2Color, uLight2Intensity),
  );
  const sphereFacing = clamp(
    dot(normalize(normalLocal), vec3(0, 0, 1)),
    float(0),
    float(1),
  );
  const innerCore = pow(sphereFacing, float(2.4)).mul(uCore);
  const shaded = uColor.mul(litColor.add(uAmbient).add(innerCore)).mul(float(1).add(sparkTwinkle));
  const glowFactor = pow(
    clamp(physOffNode.length().mul(uGlowSensitivity), float(0), float(1)),
    uGlowPow,
  ).mul(uGlowActive);
  material.colorNode = mix(shaded, uGlow, clamp(glowFactor, float(0), float(1)));

  let postProcessing: THREE.PostProcessing | null = null;
  if (useBloom) {
    postProcessing = new THREE.PostProcessing(renderer);
    const scenePass = pass(scene, camera);
    const sceneColor = scenePass.getTextureNode("output");
    const bloomPass = bloom(sceneColor, 1.2, 0.85, 0.35);
    postProcessing.outputNode = sceneColor.add(bloomPass);
  }

  const pointerNdc = new THREE.Vector2();
  const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const raycaster = new THREE.Raycaster();
  const targetPos = new THREE.Vector3();
  const pusherPos = new THREE.Vector3();
  const pusherPrev = new THREE.Vector3();
  const pusherVel = new THREE.Vector3();
  const localPusher = new THREE.Vector3();
  const localVel = new THREE.Vector3();
  let pointerOver = false;
  let pusherInit = false;
  let capturedId: number | null = null;
  let lastTime = performance.now();
  let visible = true;

  const worldLeft = new THREE.Vector3();
  const worldRight = new THREE.Vector3();
  const worldCenter = new THREE.Vector3();

  const unprojectClient = (
    clientX: number,
    clientY: number,
    target: THREE.Vector3,
  ) => {
    const rect = host.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNdc, camera);
    return Boolean(raycaster.ray.intersectPlane(hitPlane, target));
  };

  const bakeLogoToDom = () => {
    const logoRect = logoHost.getBoundingClientRect();
    if (logoRect.width < 2) return;
    const midY = logoRect.top + logoRect.height / 2;
    if (
      !unprojectClient(logoRect.left, midY, worldLeft) ||
      !unprojectClient(logoRect.right, midY, worldRight) ||
      !unprojectClient(
        logoRect.left + logoRect.width / 2,
        midY,
        worldCenter,
      )
    ) {
      return;
    }
    const scale = worldLeft.distanceTo(worldRight) / LOGO_WIDTH;
    if (!Number.isFinite(scale) || scale <= 0) return;
    logoGroup.position.copy(worldCenter);
    logoGroup.scale.setScalar(scale);
    logoGroup.updateMatrixWorld(true);
    instancedMesh.visible = true;
    return true;
  };

  const fitCamera = (width: number, height: number) => {
    const aspect = Math.max(width / Math.max(height, 1), 0.01);
    camera.aspect = aspect;
    const fov = (camera.fov * Math.PI) / 180;
    const dist = 6 / (Math.tan(fov / 2) * aspect);
    camera.position.set(0, 0, dist + 0.35);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    bakeLogoToDom();
  };

  const setSize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, budget.maxPixelRatio),
    );
    renderer.setSize(width, height, false);
    fitCamera(width, height);
    if (postProcessing) postProcessing.needsUpdate = true;
  };
  setSize();

  const projectPointer = (event: PointerEvent) => {
    unprojectClient(event.clientX, event.clientY, targetPos);
  };

  const onPointerDown = (event: PointerEvent) => {
    pointerOver = true;
    projectPointer(event);
    capturedId = event.pointerId;
    try {
      logoHost.setPointerCapture(event.pointerId);
    } catch {
      /* Safari may throw if the node is not yet capturing-capable. */
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" && capturedId !== event.pointerId) return;
    pointerOver = true;
    projectPointer(event);
  };

  const endPointer = (event: PointerEvent) => {
    if (capturedId !== null && event.pointerId !== capturedId) return;
    pointerOver = false;
    capturedId = null;
    try {
      if (logoHost.hasPointerCapture(event.pointerId)) {
        logoHost.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* ignore */
    }
  };

  const onTouchMove = (event: TouchEvent) => {
    if (capturedId === null) return;
    event.preventDefault();
    const touch = event.touches[0];
    if (!touch) return;
    pointerOver = true;
    unprojectClient(touch.clientX, touch.clientY, targetPos);
  };

  logoHost.addEventListener("pointerdown", onPointerDown);
  logoHost.addEventListener("pointermove", onPointerMove);
  logoHost.addEventListener("pointerup", endPointer);
  logoHost.addEventListener("pointercancel", endPointer);
  const onLostCapture = () => {
    capturedId = null;
    pointerOver = false;
  };
  const onPointerLeave = (event: PointerEvent) => {
    if (capturedId !== null) return;
    if (event.pointerType === "touch") return;
    pointerOver = false;
  };
  logoHost.addEventListener("lostpointercapture", onLostCapture);
  logoHost.addEventListener("pointerleave", onPointerLeave);
  logoHost.addEventListener("touchmove", onTouchMove, { passive: false });

  const resizeObserver = new ResizeObserver(setSize);
  resizeObserver.observe(host);
  resizeObserver.observe(logoHost);
  const visibility = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    },
    { rootMargin: "80px" },
  );
  visibility.observe(host);

  let alive = true;
  let idleFadeStarted = false;
  let firstRender = true;
  
  const animate = () => {
    if (!alive) return;
    const now = performance.now();
    const delta = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    if (!visible) return;
    
    // Start fade-in after first render and when logo is visible
    if (firstRender && instancedMesh.visible) {
      firstRender = false;
      idleFadeStarted = true;
    }
    
    if (instancedMesh.visible) bakeLogoToDom();

    // Fade in idle effects gradually after entrance
    if (idleFadeStarted && uIdleLife.value < 1) {
      uIdleLife.value = Math.min(1, uIdleLife.value + delta / 1.5);
    }
    
    uPhysDt.value = delta;
    uPusherAxis.value.set(0, 0, 1);
    if (pointerOver) {
      if (!pusherInit) {
        pusherPos.copy(targetPos);
        pusherPrev.copy(targetPos);
        pusherInit = true;
      }
      const follow = 1 - Math.exp(-16 * delta);
      pusherPos.lerp(targetPos, follow);
      pusherVel
        .subVectors(pusherPos, pusherPrev)
        .divideScalar(Math.max(delta, 0.001))
        .clampLength(0, 40);
      pusherPrev.copy(pusherPos);
      localPusher.copy(pusherPos);

      logoGroup.worldToLocal(localPusher);
      localVel.copy(pusherVel);
      const invScale = 1 / Math.max(logoGroup.scale.x, 0.0001);
      localVel.multiplyScalar(invScale);
      uPusherPos.value.copy(localPusher);
      uPusherVel.value.copy(localVel);
      uPusherActive.value = 1;
    } else {
      uPusherActive.value = 0;
      pusherVel.multiplyScalar(0.82);
      localVel.copy(pusherVel);
      const invScale = 1 / Math.max(logoGroup.scale.x, 0.0001);
      localVel.multiplyScalar(invScale);
      uPusherVel.value.copy(localVel);
    }

    renderer.computeAsync(computeUpdate);
    if (postProcessing) postProcessing.renderAsync();
    else renderer.renderAsync(scene, camera);
  };
  renderer.setAnimationLoop(animate);
  onReady?.();

  return () => {
    alive = false;
    renderer.setAnimationLoop(null);
    logoHost.removeEventListener("pointerdown", onPointerDown);
    logoHost.removeEventListener("pointermove", onPointerMove);
    logoHost.removeEventListener("pointerup", endPointer);
    logoHost.removeEventListener("pointercancel", endPointer);
    logoHost.removeEventListener("lostpointercapture", onLostCapture);
    logoHost.removeEventListener("pointerleave", onPointerLeave);
    logoHost.removeEventListener("touchmove", onTouchMove);
    resizeObserver.disconnect();
    visibility.disconnect();
    postProcessing?.dispose();
    sphereGeo.dispose();
    material.dispose();
    renderer.dispose();
  };
}
