"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion/gsap";

/**
 * WebGL dot-mandala: ~7000 particles scattered in a slow-breathing cloud
 * assemble into a nine-ring mandala, rotate ring-by-ring, shy away from the
 * cursor, and dissolve outward as the visitor scrolls into the page.
 */

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;   // 0 scattered -> 1 mandala
  uniform float uScroll;     // 0 hero pinned -> 1 dissolved
  uniform vec2  uMouse;      // world-space pointer
  uniform float uPixelRatio;

  attribute vec3  aScatter;
  attribute float aRing;     // 0..1 normalized ring index
  attribute float aDelay;    // per-particle assembly stagger
  attribute float aSize;
  attribute float aColor;    // palette selector 0..1
  attribute float aTwinkle;

  varying float vColor;
  varying float vAlpha;

  void main() {
    // Per-particle eased assembly progress
    float p = clamp((uProgress - aDelay) / 0.55, 0.0, 1.0);
    p = p * p * (3.0 - 2.0 * p);

    // Ring-dependent rotation, outer rings slower, alternating direction
    float dir = mix(1.0, -1.0, step(0.5, fract(aRing * 4.5)));
    float angle = uTime * dir * mix(0.14, 0.035, aRing);
    float ca = cos(angle);
    float sa = sin(angle);
    vec3 target = vec3(
      position.x * ca - position.y * sa,
      position.x * sa + position.y * ca,
      position.z
    );

    // Breathing while scattered
    vec3 scatter = aScatter * (1.0 + 0.06 * sin(uTime * 0.6 + aDelay * 12.0));

    vec3 pos = mix(scatter, target, p);

    // Scroll: bloom outward and drift forward. The forward drift is kept
    // modest because gl_PointSize below divides by view depth — pushing
    // particles right up to the near plane multiplies every sprite's area at
    // the exact moment the visitor is scrolling.
    float ease = uScroll * uScroll;
    pos.xy *= 1.0 + ease * 2.6;
    pos.z += ease * 1.2;

    // Cursor repulsion
    vec2 toMouse = pos.xy - uMouse;
    float d = length(toMouse);
    float force = exp(-d * d * 9.0) * 0.22;
    pos.xy += normalize(toMouse + 0.0001) * force;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.75 + 0.25 * sin(uTime * (1.2 + aTwinkle * 2.0) + aTwinkle * 40.0);
    // Shrink through the dissolve so the outward bloom costs roughly flat
    // fill rate instead of ballooning as particles near the camera.
    gl_PointSize =
      aSize * uPixelRatio * twinkle * (1.0 / -mv.z) * mix(0.6, 1.0, p) * (1.0 - ease * 0.55);

    vColor = aColor;
    vAlpha = mix(0.35, 1.0, p) * (1.0 - ease) * twinkle;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uGold;
  uniform vec3 uIndigo;
  uniform vec3 uRose;
  uniform vec3 uTeal;

  varying float vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float disc = smoothstep(0.5, 0.32, d);
    if (disc < 0.01) discard;

    vec3 color = uGold;
    if (vColor < 0.25)      color = uIndigo;
    else if (vColor < 0.45) color = uTeal;
    else if (vColor < 0.62) color = uRose;

    gl_FragColor = vec4(color, disc * vAlpha);
  }
`;

interface RingSpec {
  radius: number;
  count: number;
  /** petal wobble: amplitude + lobe count (0 amp = perfect circle) */
  amp: number;
  lobes: number;
  jitter: number;
  size: [number, number];
}

/**
 * Fragment cost scales with the square of the device pixel ratio (both the
 * canvas and, via uPixelRatio, every point sprite). Phones get a hard cap;
 * desktops get a fragment budget so a 5K panel doesn't shade four times the
 * pixels of a laptop for a picture that looks the same.
 */
function resolvePixelRatio(cssWidth: number, cssHeight: number) {
  const dpr = window.devicePixelRatio || 1;
  if (window.innerWidth < 768) return Math.min(dpr, 1.5);
  const area = Math.max(cssWidth * cssHeight, 1);
  const budgeted = Math.sqrt(3_200_000 / area);
  return Math.max(1, Math.min(dpr, 2, budgeted));
}

/** Sparser field on phones, where the mandala renders at a fraction the size. */
function resolveDensity() {
  const w = window.innerWidth;
  if (w < 768) return 0.45;
  if (w < 1280) return 0.75;
  return 1;
}

function buildGeometry(density: number) {
  const rings: RingSpec[] = [
    { radius: 0.045, count: 90, amp: 0, lobes: 0, jitter: 0.012, size: [26, 40] },
    { radius: 0.16, count: 260, amp: 0.02, lobes: 8, jitter: 0.008, size: [18, 30] },
    { radius: 0.27, count: 380, amp: 0.045, lobes: 8, jitter: 0.01, size: [16, 28] },
    { radius: 0.4, count: 520, amp: 0.03, lobes: 12, jitter: 0.012, size: [14, 26] },
    { radius: 0.53, count: 700, amp: 0.065, lobes: 12, jitter: 0.012, size: [14, 24] },
    { radius: 0.67, count: 850, amp: 0.045, lobes: 16, jitter: 0.014, size: [12, 22] },
    { radius: 0.8, count: 1000, amp: 0.085, lobes: 16, jitter: 0.014, size: [12, 22] },
    { radius: 0.95, count: 1200, amp: 0.05, lobes: 24, jitter: 0.016, size: [10, 20] },
    { radius: 1.08, count: 1400, amp: 0.09, lobes: 24, jitter: 0.02, size: [10, 18] },
  ];

  const counts = rings.map((r) => Math.max(24, Math.round(r.count * density)));
  const total = counts.reduce((n, c) => n + c, 0);
  const positions = new Float32Array(total * 3);
  const scatters = new Float32Array(total * 3);
  const ringAttr = new Float32Array(total);
  const delays = new Float32Array(total);
  const sizes = new Float32Array(total);
  const colors = new Float32Array(total);
  const twinkles = new Float32Array(total);

  let i = 0;
  rings.forEach((ring, ringIndex) => {
    const count = counts[ringIndex];
    for (let k = 0; k < count; k++) {
      const theta = (k / count) * Math.PI * 2;
      const wobble = ring.amp * Math.sin(ring.lobes * theta);
      // second harmonic gives the petals an ornate, drawn quality
      const wobble2 = ring.amp * 0.35 * Math.sin(ring.lobes * 2 * theta + 1.3);
      const r =
        ring.radius + wobble + wobble2 + (Math.random() - 0.5) * ring.jitter * 2;

      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.sin(theta) * r;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.02;

      // scatter: a loose sphere shell around the scene
      const sTheta = Math.random() * Math.PI * 2;
      const sPhi = Math.acos(2 * Math.random() - 1);
      const sR = 1.6 + Math.random() * 1.4;
      scatters[i * 3] = Math.sin(sPhi) * Math.cos(sTheta) * sR;
      scatters[i * 3 + 1] = Math.sin(sPhi) * Math.sin(sTheta) * sR * 0.7;
      scatters[i * 3 + 2] = Math.cos(sPhi) * sR * 0.5 - 0.4;

      ringAttr[i] = ringIndex / (rings.length - 1);
      delays[i] = ringIndex * 0.05 + Math.random() * 0.28;
      sizes[i] =
        ring.size[0] + Math.random() * (ring.size[1] - ring.size[0]);
      // center bindu skews gold; outward rings mix in indigo/teal/rose
      colors[i] =
        ringIndex === 0 ? 0.8 : Math.random() * (0.55 + ringAttr[i] * 0.45);
      twinkles[i] = Math.random();
      i++;
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aScatter", new THREE.BufferAttribute(scatters, 3));
  geometry.setAttribute("aRing", new THREE.BufferAttribute(ringAttr, 1));
  geometry.setAttribute("aDelay", new THREE.BufferAttribute(delays, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 1));
  geometry.setAttribute("aTwinkle", new THREE.BufferAttribute(twinkles, 1));
  return geometry;
}

export function HeroMandala({ className }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || prefersReducedMotion()) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return; // no WebGL — the SVG fallback behind the canvas remains visible
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 12);
    camera.position.z = 2.6;

    let pixelRatio = resolvePixelRatio(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(pixelRatio);
    mount.appendChild(renderer.domElement);

    const geometry = buildGeometry(resolveDensity());
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uScroll: { value: 0 },
        uMouse: { value: new THREE.Vector2(99, 99) },
        uPixelRatio: { value: pixelRatio },
        uGold: { value: new THREE.Color("#b08a34") },
        uIndigo: { value: new THREE.Color("#2b2350") },
        uRose: { value: new THREE.Color("#b65f73") },
        uTeal: { value: new THREE.Color("#1f6f6b") },
      },
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      pixelRatio = resolvePixelRatio(w, h);
      renderer.setPixelRatio(pixelRatio);
      material.uniforms.uPixelRatio.value = pixelRatio;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // keep the mandala fully in frame on any aspect
      points.scale.setScalar(Math.min(1, camera.aspect) * 1.0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Pointer -> world coordinates on the z=0 plane
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const ndc = new THREE.Vector2();
    const world = new THREE.Vector3();
    const targetMouse = new THREE.Vector2(99, 99);
    const onPointerMove = (e: PointerEvent) => {
      const rect = mount.getBoundingClientRect();
      ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      raycaster.ray.intersectPlane(plane, world);
      targetMouse.set(world.x / points.scale.x, world.y / points.scale.y);
    };
    const onPointerLeave = () => targetMouse.set(99, 99);
    mount.addEventListener("pointermove", onPointerMove, { passive: true });
    mount.addEventListener("pointerleave", onPointerLeave);

    // Assembly animation
    // The scene now mounts on an idle frame rather than at hydration, so the
    // assembly starts as good as immediately.
    gsap.to(material.uniforms.uProgress, {
      value: 1,
      duration: 3.4,
      ease: "power2.inOut",
      delay: 0.1,
    });

    // Scroll-driven dissolution
    const st = ScrollTrigger.create({
      trigger: mount,
      start: "top top",
      end: "bottom top",
      scrub: 0.4,
      onUpdate: (self) => {
        material.uniforms.uScroll.value = self.progress;
      },
    });

    // Render only while visible. (Manual clock — THREE.Clock is deprecated.)
    let raf = 0;
    let running = false;
    let epoch = performance.now();
    let pausedAt = 0;
    let blanked = false;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      // Past this point every particle is at ~zero alpha, so the draw call is
      // pure cost — and it lands while the visitor is mid-scroll. Clear once,
      // then idle until they scroll back up.
      if (material.uniforms.uScroll.value > 0.97) {
        if (blanked) return;
        blanked = true;
        renderer.clear();
        return;
      }
      blanked = false;
      material.uniforms.uTime.value = (performance.now() - epoch) / 1000;
      const m = material.uniforms.uMouse.value as THREE.Vector2;
      m.lerp(targetMouse, 0.14);
      renderer.render(scene, camera);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        if (pausedAt) epoch += performance.now() - pausedAt; // don't jump time
        raf = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && running) {
        running = false;
        pausedAt = performance.now();
        cancelAnimationFrame(raf);
      }
    });
    io.observe(mount);

    // Fade the canvas in once the first frame exists
    gsap.fromTo(
      renderer.domElement,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.9 },
    );

    return () => {
      io.disconnect();
      ro.disconnect();
      st.kill();
      cancelAnimationFrame(raf);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerleave", onPointerLeave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden
      className={`[&>canvas]:size-full [&>canvas]:block ${className ?? ""}`}
    />
  );
}
