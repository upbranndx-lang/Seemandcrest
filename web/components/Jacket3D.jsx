'use client';
import { Component, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls, Environment, Lightformer, Line, useGLTF, useProgress } from '@react-three/drei';
import { PLACES, SPOT, active } from '../lib/designer-model';
import { bridge, lowTier, use3D } from '../lib/jacket3d/store';
import { applySurface, createMaterial, loadSurface } from '../lib/jacket3d/materials';
import { jacketParts } from '../lib/jacket3d/parts';
import { artKey, artScale, makeArtwork } from '../lib/jacket3d/artwork';
import { OPEN, addSides, openDepth, opens } from '../lib/jacket3d/open';
import { chartMeshes, patchFrame, patchGeometry, sampler, uvToChart } from '../lib/jacket3d/surface';

const file = (group) => (group === 'jacket' ? '/3d/jacket.glb' : `/3d/opt-${group}.glb`);
const CENTRE = [0, -0.335, 0], FOV = 24;
const VIEWS = { front: 0, left: 90, back: 180, right: -90, inside: 0 }; // left and right are the wearer's

// Draws one new frame, with fresh shadows. Nothing is drawn while the jacket stands still.
function useRedraw() {
  const { gl, invalidate } = useThree();
  return useCallback(() => { gl.shadowMap.needsUpdate = true; invalidate(); }, [gl, invalidate]);
}

function Part({ node, part, detail, low, onDressed }) {
  const { surface, color, banded = false, bands, ao } = part, redraw = useRedraw(), geometry = addSides(part.name, node.geometry, node);
  const mesh = useRef(null), material = useMemo(() => createMaterial(banded), [banded]);
  useEffect(() => () => material.dispose(), [material]);
  const key = JSON.stringify(bands);
  useLayoutEffect(() => {
    let live = true;
    const dress = () => {
      if (!live) return;
      applySurface(material, { surface, color, bands, ao, detail, low });
      if (mesh.current) mesh.current.visible = true;
      onDressed(part.name);
      redraw();
    };
    const wait = loadSurface(surface, low, ao);
    if (wait) wait.then(dress, dress); else dress(); // until its maps are here, a part keeps its old fabric
    return () => { live = false; };
  }, [material, surface, color, key, ao, detail, low, redraw]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh ref={mesh} name={part.name} geometry={geometry} material={material} customDepthMaterial={openDepth} position={node.position} quaternion={node.quaternion} scale={node.scale} visible={false} castShadow={!/stitching|lining/.test(part.name)} receiveShadow />;
}

// The jacket on show. With `onReady` it is a hidden second one, dressed only to take a picture of another design.
function Jacket({ s, low, onReady, children }) {
  const parts = jacketParts(s), groups = [...new Set(parts.map((p) => p.group))];
  const files = useGLTF(groups.map(file), false, true), root = useRef(null), redraw = useRedraw(), { gl, scene, camera } = useThree();
  const nodes = Object.assign({}, ...files.map((f) => f.nodes)), [meshes, setMeshes] = useState([]);
  const names = parts.filter((p) => nodes[p.name]).map((p) => p.name), sign = names.join(), dressed = useRef(new Set()), shown = useRef(false);
  const onDressed = useCallback((name) => {
    dressed.current.add(name);
    if (shown.current || !sign.split(',').every((n) => dressed.current.has(n))) return;
    shown.current = true;
    // the graphics driver builds the fabrics in the background; drawing them straight away froze the page for a second
    const show = () => { if (!root.current) return; root.current.visible = true; if (onReady) { onReady(); return; } redraw(); use3D.setState({ ready: true }); };
    gl.compileAsync(scene, camera).then(show, show);
  }, [sign, gl, scene, camera, redraw, onReady]);
  useLayoutEffect(() => { setMeshes(root.current.children.filter((m) => m.isMesh)); redraw(); }, [sign, redraw]);
  return (
    <group name={onReady ? 'spare' : 'main'} visible={!onReady}>
      <group ref={root} visible={shown.current} {...(onReady ? {} : { onDoubleClick: (e) => { e.stopPropagation(); bridge.viewer?.focus(e.point); }, onClick: (e) => { if (e.delta < 5) pickPlace(e, meshes); } })}>
        {parts.map((p) => nodes[p.name] && <Part key={p.name + (p.banded ? 'b' : '')} node={nodes[p.name]} part={p} detail={s.detail} low={low} onDressed={onDressed} />)}
      </group>
      {!!meshes.length && children(meshes)}
    </group>
  );
}

// A click on bare cloth opens the placement nearest to it.
function pickPlace(e, meshes) {
  e.stopPropagation();
  if (OPEN.value) return; // the cloth under the pointer is not where the flat pattern says
  const chart = ['front', 'back', 'sleeve_L', 'sleeve_R'].find((c) => chartMeshes(meshes, c).includes(e.object));
  if (!chart || !e.uv) { use3D.setState({ selected: null }); return; }
  const [x, y] = uvToChart(e.uv, chart), gap = ([, p]) => Math.max(Math.abs(p.x - x) / p.w, Math.abs(p.y - y) / p.h);
  const best = Object.entries(SPOT).filter(([, p]) => p.on === chart).sort((a, b) => gap(a) - gap(b))[0];
  if (gap(best) < 0.75) bridge.designer?.select(best[0]); else use3D.setState({ selected: null });
}

function Patch({ place, pl, base, meshes, low, selected, still, onSize }) {
  const [art, setArt] = useState(null), key = artKey(pl), redraw = useRedraw();
  const { gl, camera, controls } = useThree(), spot = SPOT[place], scale = artScale(pl);
  useEffect(() => {
    let live = true;
    makeArtwork(pl, place, low).then((a) => { if (live) setArt(a); else a?.dispose(); }, () => {});
    return () => { live = false; };
  }, [key, place, low]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => art?.dispose(), [art]);
  useEffect(() => { if (art) onSize(place, { w: art.w, h: art.h, thick: art.thick }); }, [art, place, onSize]);

  const at = useMemo(() => sampler(meshes, spot.on), [meshes, spot]);
  const pose = useMemo(() => art && { x: spot.x + pl.at.x / 100, y: spot.y + pl.at.y / 100, r: pl.at.r, w: art.w * scale, h: art.h * scale, base: 0.0004 + base, thick: art.thick, layers: art.layers }, [art, spot, pl.at.x, pl.at.y, pl.at.r, scale, base]);
  const geometry = useMemo(() => pose && addSides('patch', patchGeometry(at, pose), { scale: { x: 1 }, position: { x: 0 } }), [at, pose]);
  const frame = useMemo(() => (pose && selected ? patchFrame(at, { ...pose, base: pose.base + pose.thick }) : []), [at, pose, selected]);
  useEffect(() => { redraw(); return () => geometry?.dispose(); }, [geometry, frame, redraw]);

  // Dragging casts a ray at the cloth itself, so the design slides over folds instead of across the screen.
  const drag = (turn) => (e) => {
    if (e.button || OPEN.value) return;
    e.stopPropagation();
    bridge.designer?.select(place);
    const cloth = chartMeshes(meshes, spot.on), ray = new THREE.Raycaster(), box = gl.domElement.getBoundingClientRect();
    const hit = (ev) => {
      ray.setFromCamera(new THREE.Vector2(((ev.clientX - box.left) / box.width) * 2 - 1, 1 - ((ev.clientY - box.top) / box.height) * 2), camera);
      const h = ray.intersectObjects(cloth, false)[0];
      return h?.uv && uvToChart(h.uv, spot.on);
    };
    const from = hit(e.nativeEvent), cx = pose.x, cy = pose.y, at0 = { ...pl.at }, scale0 = scale * 100;
    if (!from) return;
    const polar = ([x, y]) => [Math.hypot(x - cx, y - cy), Math.atan2(y - cy, x - cx)], [r0, a0] = polar(from);
    if (controls) controls.enabled = false;
    const move = (ev) => {
      ev.preventDefault();
      const p = hit(ev);
      if (!p) return;
      if (turn) { const [r, a] = polar(p); bridge.designer?.move(place, { r: at0.r - THREE.MathUtils.radToDeg(a - a0), scale: (scale0 * r) / Math.max(r0, 0.005) }); }
      else bridge.designer?.move(place, { x: at0.x + (p[0] - from[0]) * 100, y: at0.y + (p[1] - from[1]) * 100 });
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      gl.domElement.style.touchAction = 'pan-y';
      if (controls) controls.enabled = true;
      bridge.designer?.moved();
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
  if (!art || !geometry) return null;
  return (
    <group>
      <mesh name={'patch_' + place} geometry={geometry} customDepthMaterial={openDepth} {...(still ? { raycast: () => null } : {})} onPointerDown={drag(false)} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => { e.stopPropagation(); bridge.viewer?.focus(e.point); }} castShadow receiveShadow renderOrder={1 + pl.z}
        onPointerOver={() => { gl.domElement.style.cursor = 'move'; }} onPointerOut={() => { gl.domElement.style.cursor = ''; }}>
        <meshPhysicalMaterial onBeforeCompile={opens} customProgramCacheKey={() => 'opens'} map={art.map} normalMap={art.normalMap} normalScale={[1.1, 1.1]} alphaTest={0.5} alphaToCoverage roughness={art.fuzzy ? 0.95 : 0.55} sheen={low || !art.fuzzy ? 0 : 0.4} sheenRoughness={0.6} specularIntensity={art.fuzzy ? 0.15 : 0.6} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2 - pl.z} />
      </mesh>
      {frame.length > 1 && (
        <group name="handles">
          <Line points={frame} color="#3d7bff" lineWidth={1.5} dashed dashSize={0.005} gapSize={0.004} depthTest={false} renderOrder={50} transparent />
          <mesh position={frame[0]} onPointerDown={drag(true)} onClick={(e) => e.stopPropagation()} renderOrder={51}
            onPointerOver={() => { gl.domElement.style.cursor = 'nwse-resize'; }} onPointerOut={() => { gl.domElement.style.cursor = ''; }}>
            <sphereGeometry args={[low ? 0.011 : 0.007, 20, 14]} />
            <meshBasicMaterial color="#3d7bff" depthTest={false} transparent toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Patches({ s, meshes, low, selected, onReady }) {
  const [sizes, setSizes] = useState({});
  const onSize = useCallback((k, v) => setSizes((o) => ({ ...o, [k]: v })), []);
  // lower layers first; a design that overlaps others rests on top of them
  const order = Object.keys(PLACES).filter((k) => active(s.d[k])).sort((a, b) => s.d[a].z - s.d[b].z), stack = [];
  for (const k of order) {
    const z = sizes[k], pl = s.d[k], spot = SPOT[k], r = z ? (Math.hypot(z.w, z.h) / 2) * artScale(pl) : 0;
    const me = { k, on: spot.on, x: spot.x + pl.at.x / 100, y: spot.y + pl.at.y / 100, r, thick: z?.thick || 0, base: 0 };
    for (const o of stack) if (o.on === me.on && Math.hypot(o.x - me.x, o.y - me.y) < o.r + me.r) me.base = Math.max(me.base, o.base + o.thick);
    stack.push(me);
  }
  const all = order.every((k) => sizes[k]);
  useEffect(() => { if (all) onReady?.(); }, [all, onReady]);
  return stack.map((o) => <Patch key={o.k} place={o.k} pl={s.d[o.k]} base={o.base} meshes={meshes} low={low} selected={selected === o.k} still={!!onReady} onSize={onSize} />);
}

// Softboxes drawn once into a small reflection map: no picture to download.
function Studio({ low }) {
  return (
    <>
      <Environment resolution={low ? 128 : 256} frames={1} environmentIntensity={0.62}>
        <color attach="background" args={['#3a3d42']} />
        <Lightformer form="rect" intensity={5} position={[-3, 1.6, 2.4]} scale={[2, 3.2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} position={[3.4, 0.6, 2.2]} scale={[2.6, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.2} position={[-2.6, 1.4, -3]} scale={[1, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.2} position={[2.8, 1.2, -2.8]} scale={[1, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.8} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[4, 4, 1]} />
      </Environment>
      <CameraLight low={low} />
    </>
  );
}
// The key light hangs on the camera, so every side of the jacket is lit like the front.
function CameraLight({ low }) {
  const light = useRef(null), { camera, scene, gl } = useThree();
  useLayoutEffect(() => {
    const l = light.current, off = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    l.target.position.set(...CENTRE);
    scene.add(l.target);
    const place = (from = camera) => {
      off.copy(from.position).sub(l.target.position).setY(0).normalize().applyAxisAngle(up, -0.85).multiplyScalar(1.6);
      const x = l.target.position.x + off.x, z = l.target.position.z + off.z;
      if (Math.hypot(l.position.x - x, l.position.z - z) < 0.03) return;
      l.position.set(x, 0.75, z);
      gl.shadowMap.needsUpdate = true;
    };
    l.userData.place = place;
    place();
    bridge.follow = (from) => place(from);
    return () => { scene.remove(l.target); bridge.follow = null; };
  }, [camera, scene, gl]);
  return <directionalLight ref={light} intensity={2.1} castShadow shadow-mapSize={low ? [512, 512] : [1024, 1024]} shadow-bias={-0.0008} shadow-normalBias={0.012} shadow-radius={5}
    shadow-camera-left={-0.55} shadow-camera-right={0.55} shadow-camera-top={0.55} shadow-camera-bottom={-0.55} shadow-camera-near={0.3} shadow-camera-far={3} />;
}

// Opens the front in the inside view and closes it in the others.
function Opener({ open }) {
  const redraw = useRedraw();
  useEffect(() => {
    const from = OPEN.value, to = open ? 1 : 0, t0 = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from === to) return;
    let id;
    const step = (now) => {
      const k = calm ? 1 : Math.min(1, Math.max(0, now - t0) / 750);
      OPEN.value = from + (to - from) * k * k * (3 - 2 * k);
      redraw();
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [open, redraw]);
  useEffect(() => () => { OPEN.value = 0; }, []);
  return null;
}

// Dresses a hidden jacket in another design and photographs it, for cart and library designs that have no picture yet.
function Spare({ job, low }) {
  const got = useRef({}), done = useRef(false);
  const finish = useCallback(() => {
    if (done.current || !got.current.jacket) return;
    done.current = true;
    requestAnimationFrame(() => job.done((o) => bridge.viewer?.picture({ ...o, spare: true })));
  }, [job]);
  const ready = useCallback((k) => { got.current[k] = true; if (got.current.jacket && got.current.patches) finish(); }, [finish]);
  const jacket = useCallback(() => ready('jacket'), [ready]), patches = useCallback(() => ready('patches'), [ready]);
  useEffect(() => { const t = setTimeout(() => { if (got.current.jacket) finish(); else if (!done.current) { done.current = true; job.done(null); } }, 12000); return () => clearTimeout(t); }, [job, finish]); // a design that cannot be drawn must not hold up the rest
  return <Jacket s={job.s} low={low} onReady={jacket}>{(meshes) => <Patches s={job.s} meshes={meshes} low={low} onReady={patches} />}</Jacket>;
}

// A slow graphics chip gets fewer pixels while the jacket moves and the full picture once it rests.
function Adapt({ dpr }) {
  const setDpr = useThree((o) => o.setDpr), k = useRef({ q: 1, cut: false, slow: 0, last: 0, timer: 0 }).current;
  useEffect(() => () => clearTimeout(k.timer), [k]);
  useFrame(() => {
    const now = performance.now(), ms = now - k.last;
    k.last = now;
    clearTimeout(k.timer);
    k.timer = setTimeout(() => { k.slow = 0; if (k.cut) { k.cut = false; setDpr(dpr); } }, 220); // setDpr draws a frame, so only when it changes something
    if (ms > 200) return; // the first frame of a move
    k.slow = Math.max(0, k.slow + (ms > 26 ? 1 : -0.5));
    const worse = k.slow > 7 && k.q > 0.6;
    if (worse) { k.q -= 0.2; k.slow = 0; }
    if (worse || (k.q < 1 && !k.cut)) { k.cut = true; setDpr(dpr * k.q); } // a device that was slow before starts reduced
  });
  return null;
}

function Rig() {
  const ref = useRef(null), { size, gl, scene, camera, invalidate } = useThree();
  const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), far = Math.max(0.49 / t, (0.36 / t) * (size.height / Math.max(150, size.height - 124)), 0.47 / t / (size.width / size.height)) + 0.18; // room for the buttons above and below the jacket
  useEffect(() => {
    const c = ref.current, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, polar = THREE.MathUtils.degToRad(87);
    gl.domElement.style.touchAction = 'pan-y'; // a finger can still scroll the page up and down
    const go = (view, smooth = !calm) => {
      c.normalizeRotations();
      let a = THREE.MathUtils.degToRad(VIEWS[view] ?? 0);
      while (a - c.azimuthAngle > Math.PI) a -= 2 * Math.PI; // the short way round
      while (a - c.azimuthAngle < -Math.PI) a += 2 * Math.PI;
      c.rotateTo(a, view === 'inside' ? THREE.MathUtils.degToRad(80) : polar, smooth);
      c.setTarget(...CENTRE, smooth);
      c.dollyTo(far, smooth);
      invalidate();
    };
    const aim = () => c.getSpherical(new THREE.Spherical(), true).radius, near = () => aim() < far * 0.8; // where the camera is heading, not where it is mid-move
    bridge.viewer = {
      go, reset: () => go('front'),
      focus(p) { if (near()) { c.setTarget(...CENTRE, !calm); c.dollyTo(far, !calm); } else { c.setTarget(p.x, p.y, p.z, !calm); c.dollyTo(far * 0.42, !calm); } invalidate(); },
      zoom(on) { c.dollyTo(on ? far * 0.55 : far, !calm); if (!on) c.setTarget(...CENTRE, !calm); invalidate(); },
      step(k) { c.dollyTo(THREE.MathUtils.clamp(aim() * k, 0.45, far * 1.25), !calm); invalidate(); },
      // the closed jacket from the front (or the back) on a clear background; `spare` takes the hidden second jacket
      picture({ spare = false, back = false, w = 400 } = {}) {
        const h = Math.round(w * 0.92), ratio = gl.getPixelRatio(), old = gl.getSize(new THREE.Vector2()), open = OPEN.value, cam = new THREE.PerspectiveCamera(FOV, w / h, 0.05, 12);
        const hide = [scene.getObjectByName('handles'), spare && scene.getObjectByName('main')].filter(Boolean), other = spare && scene.getObjectByName('spare'), shot = () => { gl.shadowMap.needsUpdate = true; };
        cam.position.setFromSphericalCoords(Math.max(0.41 / t, 0.46 / t / (w / h)) + 0.1, polar, back ? Math.PI : 0).add(new THREE.Vector3(...CENTRE).setY(-0.322));
        cam.lookAt(0, -0.322, 0);
        hide.forEach((o) => { o.visible = false; });
        if (other) other.visible = true;
        OPEN.value = 0;
        bridge.follow?.(cam);
        gl.setPixelRatio(1); gl.setSize(w, h, false); shot();
        gl.render(scene, cam);
        const url = gl.domElement.toDataURL('image/webp', 0.88);
        hide.forEach((o) => { o.visible = true; });
        if (other) other.visible = false;
        OPEN.value = open;
        bridge.follow?.();
        gl.setPixelRatio(ratio); gl.setSize(old.x, old.y, false); shot();
        gl.render(scene, camera); // straight away, or the stage would blink
        return url;
      },
      snapshot(w, h) { // the current angle at print size, on a clear background
        const ratio = gl.getPixelRatio(), old = gl.getSize(new THREE.Vector2()), aspect = camera.aspect, handles = scene.getObjectByName('handles');
        if (handles) handles.visible = false;
        gl.setPixelRatio(1); gl.setSize(w, h, false); camera.aspect = w / h; camera.zoom = Math.min(1, w / h / 0.93); camera.updateProjectionMatrix();
        gl.render(scene, camera);
        const url = gl.domElement.toDataURL('image/png');
        if (handles) handles.visible = true;
        camera.aspect = aspect; camera.zoom = 1; camera.updateProjectionMatrix(); gl.setPixelRatio(ratio); gl.setSize(old.x, old.y, false);
        invalidate();
        return url;
      },
    };
    go(use3D.getState().view, false);
    const off = use3D.subscribe((n, o) => { if (n.view !== o.view) go(n.view); });
    return () => { off(); bridge.viewer = null; };
  }, [far, gl, scene, camera, invalidate]);
  return <CameraControls ref={ref} makeDefault minDistance={0.45} maxDistance={far * 1.25} minPolarAngle={0.5} maxPolarAngle={2.1} smoothTime={0.28} draggingSmoothTime={0.1} truckSpeed={0} dollySpeed={0.6} onChange={() => bridge.follow?.()} />;
}

class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.error('3D jacket:', e); use3D.setState({ failed: true, ready: false }); }
  render() { return this.state.failed ? null : this.props.children; }
}

function Loading() {
  const { progress } = useProgress(), top = useRef(0);
  top.current = Math.max(top.current, Math.min(99, Math.round(progress))); // the count of files grows as it goes; never run backwards
  return <div className="v3load" role="progressbar" aria-label="Loading the 3D jacket" aria-valuemin={0} aria-valuemax={100} aria-valuenow={top.current}><i style={{ width: top.current + '%' }} /><span>Loading 3D jacket · {top.current}%</span></div>;
}

const LABELS = [['front', 'Front'], ['back', 'Back'], ['left', 'Left'], ['right', 'Right'], ['inside', 'Inside']];
export default function Jacket3D() {
  const now = use3D((o) => o.s), view = use3D((o) => o.view), selected = use3D((o) => o.selected), ready = use3D((o) => o.ready), failed = use3D((o) => o.failed), job = use3D((o) => o.job);
  const s = useDeferredValue(now), inside = view === 'inside'; // the old jacket stays up while a new part loads
  const [low] = useState(lowTier);
  const [dpr, setDpr] = useState(1);
  useEffect(() => { // also after the window moves to another screen
    const fit = () => setDpr(Math.min(low ? 1.5 : 2, devicePixelRatio));
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [low]);
  useEffect(() => () => use3D.setState({ ready: false, selected: null }), []);
  if (failed || !s) return null;
  return (
    <div className="v3">
      <Guard>
        <Canvas frameloop="demand" shadows="percentage" dpr={dpr} resize={{ scroll: false, debounce: { scroll: 0, resize: 120 } }} camera={{ fov: FOV, near: 0.05, far: 12, position: [0, -0.25, 2.4] }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          aria-label="3D varsity jacket. Drag to turn it, scroll or pinch to zoom, double-click to look closer."
          onCreated={({ gl }) => { gl.toneMapping = THREE.LinearToneMapping; /* the other curves shift fabric colours away from the swatch */ gl.toneMappingExposure = 1.05; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); use3D.setState({ failed: true, ready: false }); }); }}
          onPointerMissed={() => use3D.setState({ selected: null })}>
          <Studio low={low} />
          <Rig />
          <Adapt dpr={dpr} />
          <Opener open={inside} />
          <Suspense fallback={null}>
            <Jacket s={s} low={low}>{(meshes) => <Patches s={s} meshes={meshes} low={low} selected={inside ? null : selected} />}</Jacket>
          </Suspense>
          {ready && job && <Suspense fallback={null}><Spare key={job.id} job={job} low={low} /></Suspense>}
        </Canvas>
      </Guard>
      {!ready && <Loading />}
      {ready && (
        <div className="v3bar" role="group" aria-label="Camera">
          {LABELS.map(([k, l]) => <button key={k} type="button" className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => { bridge.designer?.view(k); bridge.viewer?.go(k); }}>{l}</button>)}
          <button type="button" aria-label="Zoom out" onClick={() => bridge.viewer?.step(1.2)}>−</button>
          <button type="button" aria-label="Zoom in" onClick={() => bridge.viewer?.step(1 / 1.2)}>+</button>
        </div>
      )}
    </div>
  );
}
