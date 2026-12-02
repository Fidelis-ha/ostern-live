import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { INTERACTIVE_NPCS } from './data/dialogues';
import { CharismaChoice, NpcConfig } from './types';
import { CourtyardSoundscape } from './audio/soundscape';
import { PlayerController } from './controls/playerController';
import { StoryCamRecorder } from './recorder/storyRecorder';
import { StoryEditorController } from './editor/storyEditor';
import { StoryArchivePlayer } from './archive/storyArchive';
import { DemoDirector } from './demo/demoDirector';
import {
  createSpringWaterMaterial,
  createPouringStreamMaterial,
} from './shaders/waterShader';
import {
  listAllStories,
  exportStoryForWhatsApp,
  PREINSTALLED_DEMO_STORY,
} from './storage/storyStore';

interface AnimatedNpcRuntime {
  root: THREE.Object3D;
  headBone?: THREE.Object3D;
  morphMeshes: Array<{
    mesh: THREE.Mesh;
    mouthIdx?: number;
    blinkIdx?: number;
  }>;
  lookBlend: number;
  nextBlinkAt: number;
  blinkEndAt: number;
}

class OsternLiveApp {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mixers: THREE.AnimationMixer[] = [];
  private npcRuntimes = new Map<string, AnimatedNpcRuntime>();

  private passerby1?: THREE.Object3D;
  private passerby2?: THREE.Object3D;
  private waterMaterials: THREE.ShaderMaterial[] = [];
  private waterDroplets: THREE.Points | null = null;
  private dustMotes: THREE.Points | null = null;
  private clothMeshes: THREE.Mesh[] = [];

  private soundscape: CourtyardSoundscape;
  private player: PlayerController;
  private recorder: StoryCamRecorder;
  private editor: StoryEditorController;
  private archive: StoryArchivePlayer;
  private demo: DemoDirector;

  private zoomLevel: 1 | 2 = 1;
  private baseFov = 62;
  private focusedNpc: NpcConfig | null = null;
  private activeDialogueNpc: NpcConfig | null = null;
  private activeTalkingSpeaker: string | null = null;
  private currentSubState: { speaker: string | null; text: string | null } = {
    speaker: null,
    text: null,
  };

  private clock = new THREE.Clock();
  private elapsedSec = 0;
  private headlessCaptureMode = false;

  constructor() {
    this.canvas = document.getElementById('world-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Neutral documentary daylight rendering (zero cinematic bloom or heavy filmic LUT)
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.createNaturalSpringSkyDome();

    this.camera = new THREE.PerspectiveCamera(
      this.baseFov,
      window.innerWidth / window.innerHeight,
      0.1,
      120,
    );

    this.setupDaylight();

    this.soundscape = new CourtyardSoundscape(this.camera);
    this.soundscape.setCallbacks(
      (speaker, text) => this.updateSubtitleDom(speaker, text),
      (speakerId) => {
        this.activeTalkingSpeaker = speakerId;
      },
    );

    this.player = new PlayerController(
      this.camera,
      this.scene,
      this.canvas,
      document.getElementById('joystick-zone')!,
      document.getElementById('joystick-stick')!,
      () => this.soundscape.playFootstep(),
    );
    this.player.controlsLocked = true;

    this.recorder = new StoryCamRecorder(
      this.canvas,
      this.soundscape.recordDestination,
      () => this.currentSubState,
      () => this.soundscape.recordedSubtitleCues,
    );

    this.editor = new StoryEditorController(() => {
      void this.refreshArchiveBadge();
    });

    this.archive = new StoryArchivePlayer(
      () => this.startInAppDemo(),
      () => void this.refreshArchiveBadge(),
    );

    this.demo = new DemoDirector(this.camera, this.soundscape, () => {
      document.getElementById('demo-end-overlay')?.classList.remove('hidden');
    });

    this.bindUiEvents();
    window.addEventListener('resize', () => this.onResize());
    this.onResize();

    // Expose deterministic camera pose hook for automated zone-by-zone visual QA
    (window as unknown as Record<string, unknown>).__osternDebugSetPose = (
      x: number,
      z: number,
      yaw: number,
      pitch = -0.04,
    ) => {
      this.player.position.set(x, this.player.eyeHeight, z);
      this.player.yaw = yaw;
      this.player.pitch = pitch;
      this.camera.position.copy(this.player.position);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = yaw;
      this.camera.rotation.x = pitch;
      this.camera.rotation.z = 0;
    };

    void this.initAsync();
  }

  /**
   * Authentic bright spring morning Jerusalem sky gradient matching Konzeptbild.jpg
   * (warm sunlit horizon haze blending into clear pale Mediterranean sky)
   */
  private createNaturalSpringSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(85, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uHorizon: { value: new THREE.Color(0xeae6dc) },
        uMidSky: { value: new THREE.Color(0xcbdbe9) },
        uZenith: { value: new THREE.Color(0x93b2d1) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uHorizon;
        uniform vec3 uMidSky;
        uniform vec3 uZenith;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
          col = mix(col, uZenith, smoothstep(0.24, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const dome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(dome);
  }

  private setupDaylight(): void {
    // Warm Jerusalem limestone bounce light + clear morning spring sun
    const hemi = new THREE.HemisphereLight(0xe4eff9, 0xc9b18e, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e6, 2.35);
    sun.position.set(8.8, 15.2, 6.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1.0;
    sun.shadow.camera.far = 42.0;
    const d = 12.0;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.018;
    this.scene.add(sun);

    // Subtle warm bounce fill from sunlit western limestone wall so shadows feel sunlit-limestone warm, never dark CG black
    const wallBounce = new THREE.DirectionalLight(0xe8d2b0, 0.48);
    wallBounce.position.set(-7.5, 4.5, -2.0);
    this.scene.add(wallBounce);
  }

  private async loadEnvironmentHdri(): Promise<void> {
    try {
      const rgbe = new RGBELoader();
      const hdrTex = await rgbe.loadAsync('/shared/hdri/morning_sky.hdr');
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      const envRT = pmrem.fromEquirectangular(hdrTex);
      this.scene.environment = envRT.texture;
      this.scene.environmentIntensity = 0.72;
      hdrTex.dispose();
      pmrem.dispose();
    } catch (e) {
      console.warn('HDRI fallback to hemisphere lighting:', e);
    }
  }

  private async initAsync(): Promise<void> {
    const statusEl = document.getElementById('loading-status')!;
    try {
      await Promise.all([
        this.loadEnvironmentHdri(),
        this.loadCourtyardGlb(),
        this.soundscape.preloadManifest(),
      ]);
      await this.refreshArchiveBadge();
      statusEl.textContent = 'Bereit · 100 % lokal im Browser';
    } catch (err) {
      console.error('Asset load error:', err);
      statusEl.textContent = 'Szene bereit';
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('captureDemo') === '1') {
      this.enterHeadlessDemoCaptureMode();
    }

    this.renderer.setAnimationLoop(() => this.tick());
  }

  private async loadCourtyardGlb(): Promise<void> {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    const texLoader = new THREE.TextureLoader();

    const [gltf, groundAoTex] = await Promise.all([
      loader.loadAsync('/scenes/hof-am-brunnen/legacy/innenhof.glb'),
      texLoader.loadAsync('/scenes/hof-am-brunnen/legacy/courtyard_ao.jpg').catch(() => null),
    ]);
    if (groundAoTex) {
      groundAoTex.colorSpace = THREE.NoColorSpace;
      groundAoTex.wrapS = THREE.ClampToEdgeWrapping;
      groundAoTex.wrapT = THREE.ClampToEdgeWrapping;
    }

    const root = gltf.scene;
    this.scene.add(root);
    this.createSawdustMotes();

    const troughWaterMat = createSpringWaterMaterial(true);
    const wellWaterMat = createSpringWaterMaterial(false);
    const streamMat = createPouringStreamMaterial();
    this.waterMaterials.push(troughWaterMat, wellWaterMat, streamMat);

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;

        // Bind Cycles raytraced Ambient Occlusion map onto CourtyardGround!
        if (m.name === 'CourtyardGround' && groundAoTex) {
          m.castShadow = false;
          const posAttr = m.geometry.getAttribute('position') as THREE.BufferAttribute;
          const uv1Arr = new Float32Array(posAttr.count * 2);
          const wp = new THREE.Vector3();
          m.updateWorldMatrix(true, false);
          for (let i = 0; i < posAttr.count; i++) {
            wp.fromBufferAttribute(posAttr, i).applyMatrix4(m.matrixWorld);
            // Matches Blender Cycles AO bake bounds X:[-11.00, 11.00], Y_bl=(-Z_three):[-12.98, 12.98]
            uv1Arr[i * 2 + 0] = (wp.x + 11.0) / 22.0;
            uv1Arr[i * 2 + 1] = (-wp.z + 12.98) / 25.96;
          }
          m.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv1Arr, 2));
          const gm = m.material as THREE.MeshStandardMaterial;
          if (gm && gm.isMeshStandardMaterial) {
            gm.aoMap = groundAoTex;
            gm.aoMapIntensity = 0.95;
            // Subtle contact dirt darkening even in direct sun where walls/baskets touch the dusty earth
            gm.onBeforeCompile = (shader) => {
              shader.fragmentShader = shader.fragmentShader.replace(
                '#include <aomap_fragment>',
                `#include <aomap_fragment>
                 float contactDirt = mix(0.72, 1.0, clamp(texture2D(aoMap, vAoMapUv).r, 0.0, 1.0));
                 reflectedLight.directDiffuse *= contactDirt;`,
              );
            };
            gm.needsUpdate = true;
          }
        }

        // Upgrade textures anisotropy for razor-sharp oblique ground/wall clarity
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          const sm = mat as THREE.MeshStandardMaterial;
          if (sm && sm.isMeshStandardMaterial) {
            if (sm.map) sm.map.anisotropy = 8;
            if (sm.normalMap) sm.normalMap.anisotropy = 8;
            if (sm.name.startsWith('Mat_Hair_')) {
              sm.alphaTest = 0.32;
              sm.transparent = true;
              sm.side = THREE.DoubleSide;
            } else if (sm.name.startsWith('Mat_Skin_')) {
              sm.roughness = 0.62;
              sm.envMapIntensity = 0.65;
            } else if (sm.name.includes('Eye')) {
              sm.roughness = 0.06;
              sm.envMapIntensity = 1.35;
            }
          }
        }

        if (m.name.includes('WaterTrough_Surface')) {
          m.castShadow = false;
          m.material = troughWaterMat;
        } else if (m.name.includes('CourtyardWell_Water')) {
          m.castShadow = false;
          m.material = wellWaterMat;
        } else if (m.name.includes('SpilledWaterStream')) {
          m.castShadow = false;
          m.material = streamMat;
        } else if (m.name.includes('Clothesline') && m.name.includes('Cloth')) {
          this.clothMeshes.push(m);
        }
      }
    });

    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(root);
      for (const clip of gltf.animations) {
        const action = mixer.clipAction(clip);
        action.play();
      }
      this.mixers.push(mixer);
    }

    // Index NPCs, head bones, and facial morph targets (MouthOpen, Blink)!
    for (const npcCfg of INTERACTIVE_NPCS) {
      const node = root.getObjectByName(npcCfg.nodeName);
      if (node) {
        const wp = new THREE.Vector3();
        node.getWorldPosition(wp);
        npcCfg.position.set(wp.x, 0, wp.z);

        let headBone: THREE.Object3D | undefined;
        const morphMeshes: AnimatedNpcRuntime['morphMeshes'] = [];

        node.traverse((ch) => {
          if (ch.name === 'Head' || ch.name.endsWith('Head')) {
            headBone = ch;
          }
          if ((ch as THREE.Mesh).isMesh) {
            const cm = ch as THREE.Mesh;
            const dict = cm.morphTargetDictionary;
            if (dict && cm.morphTargetInfluences) {
              morphMeshes.push({
                mesh: cm,
                mouthIdx: dict['MouthOpen'],
                blinkIdx: dict['Blink'],
              });
            }
          }
        });

        this.npcRuntimes.set(npcCfg.id, {
          root: node,
          headBone,
          morphMeshes,
          lookBlend: 0,
          nextBlinkAt: 1.5 + Math.random() * 3.0,
          blinkEndAt: 0,
        });
      }
    }

    this.passerby1 = root.getObjectByName('NPC_Passerby_1') ?? undefined;
    this.passerby2 = root.getObjectByName('NPC_Passerby_2') ?? undefined;

    const streamObj = root.getObjectByName('SpilledWaterStream');
    if (streamObj) {
      const spPos = new THREE.Vector3();
      streamObj.getWorldPosition(spPos);
      this.createWaterSplashParticles(spPos);
    }
  }

  private createSoftPointSprite(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }

  private createSawdustMotes(): void {
    // Subtle physical wood-dust motes drifting around CarpenterBench (no artificial fog or god rays)
    const count = 42;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = 3.8 + (Math.random() - 0.5) * 1.8;
      positions[i * 3 + 1] = 0.5 + Math.random() * 1.4;
      positions[i * 3 + 2] = -2.1 + (Math.random() - 0.5) * 2.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe8d9be,
      size: 0.022,
      map: this.createSoftPointSprite(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.dustMotes = new THREE.Points(geo, mat);
    this.scene.add(this.dustMotes);
  }

  private createWaterSplashParticles(origin: THREE.Vector3): void {
    const count = 38;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = origin.x + (Math.random() - 0.5) * 0.045;
      positions[i * 3 + 1] = origin.y - (i / count) * 0.20;
      positions[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.045;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.userData.origin = origin.clone();
    const mat = new THREE.PointsMaterial({
      color: 0xf0f8fb,
      size: 0.032,
      map: this.createSoftPointSprite(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.waterDroplets = new THREE.Points(geo, mat);
    this.scene.add(this.waterDroplets);
  }

  private updateCourtyardDynamicLife(dt: number, t: number): void {
    for (const wm of this.waterMaterials) {
      wm.uniforms.uTime.value = t;
    }

    if (this.waterDroplets) {
      const posAttr = this.waterDroplets.geometry.getAttribute('position') as THREE.BufferAttribute;
      const orig = this.waterDroplets.geometry.userData.origin as THREE.Vector3;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * 0.78;
        if (y < orig.y - 0.20) {
          y = orig.y + 0.03;
          posAttr.setX(i, orig.x + Math.sin(t * 19 + i) * 0.018);
          posAttr.setZ(i, orig.z + Math.cos(t * 15 + i) * 0.018);
        }
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    if (this.dustMotes) {
      const dAttr = this.dustMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dAttr.count; i++) {
        let y = dAttr.getY(i) - dt * 0.06;
        if (y < 0.25) y = 1.75;
        dAttr.setY(i, y);
        dAttr.setX(i, dAttr.getX(i) + Math.sin(t * 0.8 + i) * 0.0008);
      }
      dAttr.needsUpdate = true;
    }

    this.clothMeshes.forEach((cm, idx) => {
      cm.rotation.x = Math.sin(t * 1.5 + idx * 0.85) * 0.038;
    });

    if (this.passerby1) {
      const phase1 = (t * 0.20) % (Math.PI * 2);
      const nx = -2.35 + Math.sin(phase1) * 1.15;
      const nz = -2.85 + Math.cos(phase1) * 1.45;
      const dx = Math.cos(phase1) * 1.15;
      const dz = -Math.sin(phase1) * 1.45;
      this.passerby1.position.set(nx, 0.02, nz);
      this.passerby1.rotation.y = Math.atan2(dx, dz) + Math.PI;
    }
    if (this.passerby2) {
      const phase2 = (t * 0.17 + 1.8) % (Math.PI * 2);
      const nx = 2.05 + Math.cos(phase2) * 0.95;
      const nz = -3.75 + Math.sin(phase2) * 1.25;
      const dx = -Math.sin(phase2) * 0.95;
      const dz = Math.cos(phase2) * 1.25;
      this.passerby2.position.set(nx, 0.02, nz);
      this.passerby2.rotation.y = Math.atan2(dx, dz) + Math.PI;
    }
  }

  private updateNpcGazeAndFacialLife(
    dt: number,
    tSec: number,
    demoMessengerBlend = 0,
    demoListenerBlend = 0,
    syntheticSpeakerId: string | null = null,
  ): void {
    const camWorld = new THREE.Vector3();
    this.camera.getWorldPosition(camWorld);

    const activeSpeaker = syntheticSpeakerId ?? this.activeTalkingSpeaker;
    const liveAudioLevel = syntheticSpeakerId
      ? 0.45 + 0.45 * Math.abs(Math.sin(tSec * 13.5) * Math.cos(tSec * 7.2))
      : this.soundscape.getActiveSpeechLevel();

    for (const [npcId, rt] of this.npcRuntimes.entries()) {
      // 1. Natural Eye Blinks & Live Lip-Sync Morph Targets!
      if (tSec > rt.nextBlinkAt) {
        rt.blinkEndAt = tSec + 0.16;
        rt.nextBlinkAt = tSec + 2.8 + Math.random() * 3.4;
      }
      const blinkVal =
        tSec < rt.blinkEndAt
          ? Math.sin(((rt.blinkEndAt - tSec) / 0.16) * Math.PI)
          : 0.0;

      const isSpeaking = activeSpeaker === npcId;
      const targetMouth = isSpeaking ? liveAudioLevel * 0.78 : 0.0;

      for (const mm of rt.morphMeshes) {
        const inf = mm.mesh.morphTargetInfluences;
        if (!inf) continue;
        if (mm.blinkIdx !== undefined) {
          inf[mm.blinkIdx] = blinkVal;
        }
        if (mm.mouthIdx !== undefined) {
          inf[mm.mouthIdx] = THREE.MathUtils.lerp(inf[mm.mouthIdx], targetMouth, Math.min(1, dt * 16));
        }
      }

      // 2. Smooth Natural Head Gaze Toward Player Camera During Speech/Interview
      if (!rt.headBone) continue;
      let wantLook = false;
      if (this.demo.isRunning || this.headlessCaptureMode) {
        if (npcId === 'NPC_Messenger' && demoMessengerBlend > 0.1) wantLook = true;
        if (npcId === 'NPC_Listener' && demoListenerBlend > 0.1) wantLook = true;
      } else if (
        (this.activeDialogueNpc &&
          (this.activeDialogueNpc.id === npcId ||
            (this.activeDialogueNpc.zone === 'WaterTrough' &&
              (npcId === 'NPC_Messenger' || npcId === 'NPC_Listener')))) ||
        activeSpeaker === npcId
      ) {
        wantLook = true;
      }

      const targetBlend = wantLook ? 0.68 : 0.0;
      rt.lookBlend = THREE.MathUtils.lerp(rt.lookBlend, targetBlend, Math.min(1, dt * 4.5));

      if (rt.lookBlend > 0.01) {
        const npcPos = new THREE.Vector3();
        rt.root.getWorldPosition(npcPos);
        const toCam = camWorld.clone().sub(npcPos);
        const worldYawToCam = Math.atan2(toCam.x, toCam.z);
        const relYaw = THREE.MathUtils.clamp(
          Math.atan2(
            Math.sin(worldYawToCam - rt.root.rotation.y - Math.PI),
            Math.cos(worldYawToCam - rt.root.rotation.y - Math.PI),
          ),
          -0.68,
          0.68,
        );
        const turnQuat = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          relYaw * rt.lookBlend,
        );
        rt.headBone.quaternion.multiply(turnQuat);
      }
    }
  }

  private detectFocusedNpc(): void {
    const reticleEl = document.getElementById('cam-reticle')!;
    const interactBtn = document.getElementById('btn-interact-npc')!;
    const interactLabel = document.getElementById('interact-npc-label')!;

    if (this.player.controlsLocked || this.demo.isRunning || this.activeDialogueNpc) {
      interactBtn.classList.add('hidden');
      reticleEl.classList.remove('target-locked');
      this.focusedNpc = null;
      return;
    }

    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    camForward.y = 0;
    camForward.normalize();

    let best: NpcConfig | null = null;
    let bestScore = -Infinity;

    for (const npc of INTERACTIVE_NPCS) {
      const dx = npc.position.x - this.player.position.x;
      const dz = npc.position.z - this.player.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.65) continue;

      const dir = new THREE.Vector3(dx, 0, dz).normalize();
      const dot = camForward.dot(dir);
      if (dot < 0.58) continue;

      const score = dot * 2.0 - dist * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = npc;
      }
    }

    this.focusedNpc = best;
    if (best) {
      reticleEl.classList.add('target-locked');
      interactLabel.textContent = best.interactPrompt;
      interactBtn.classList.remove('hidden');
    } else {
      reticleEl.classList.remove('target-locked');
      interactBtn.classList.add('hidden');
    }
  }

  private openCharismaInterview(npc: NpcConfig): void {
    this.activeDialogueNpc = npc;
    this.soundscape.setInterviewMode(true);
    document.getElementById('btn-interact-npc')?.classList.add('hidden');

    const sheet = document.getElementById('dialogue-sheet')!;
    const titleEl = document.getElementById('dialogue-npc-title')!;
    titleEl.textContent = npc.displayName;
    sheet.classList.remove('hidden');

    void this.soundscape.playVoiceLine(npc.initialReactionVoiceId);
    this.renderCharismaChoices(npc.choices);
  }

  private renderCharismaChoices(choices: CharismaChoice[]): void {
    const container = document.getElementById('dialogue-options')!;
    container.innerHTML = '';

    for (const ch of choices) {
      const btn = document.createElement('button');
      btn.className = 'charisma-option-btn';
      btn.innerHTML = `<span class="charisma-tag">[${ch.tag}]</span>${ch.playerLine}`;
      btn.addEventListener('click', () => {
        void this.soundscape.playVoiceLine(ch.npcReplyVoiceId);
        if (ch.followUpChoices && ch.followUpChoices.length > 0) {
          this.renderCharismaChoices(ch.followUpChoices);
        } else {
          container.innerHTML = '';
          const doneBtn = document.createElement('button');
          doneBtn.className = 'charisma-option-btn';
          doneBtn.innerHTML = `<span class="charisma-tag">[Weiterfilmen]</span>„Danke – ich nehme die Stimmung im Hof noch einen Moment auf.“`;
          doneBtn.addEventListener('click', () => this.closeDialogue());
          container.appendChild(doneBtn);
        }
      });
      container.appendChild(btn);
    }
  }

  private closeDialogue(): void {
    this.activeDialogueNpc = null;
    this.soundscape.setInterviewMode(false);
    document.getElementById('dialogue-sheet')?.classList.add('hidden');
  }

  private updateSubtitleDom(speaker: string | null, text: string | null): void {
    this.currentSubState = { speaker, text };
    const box = document.getElementById('subtitle-box')!;
    const spEl = document.getElementById('subtitle-speaker')!;
    const txEl = document.getElementById('subtitle-text')!;
    if (!text) {
      box.classList.add('hidden');
      return;
    }
    spEl.textContent = speaker || '';
    txEl.textContent = text;
    box.classList.remove('hidden');
  }

  private async refreshArchiveBadge(): Promise<void> {
    const stories = await listAllStories();
    const countEl = document.getElementById('archive-count')!;
    countEl.textContent = String(stories.length);
    const thumbEl = document.getElementById('archive-thumb-preview')!;
    const latestWithThumb = stories.find((s) => s.thumbnailDataUrl);
    if (latestWithThumb?.thumbnailDataUrl) {
      thumbEl.style.backgroundImage = `url(${latestWithThumb.thumbnailDataUrl})`;
    }
  }

  private startFreePlay(): void {
    document.getElementById('start-overlay')?.classList.add('hidden');
    document.getElementById('demo-end-overlay')?.classList.add('hidden');
    this.demo.stopLive();
    this.camera.fov = this.zoomLevel === 2 ? 34 : this.baseFov;
    this.camera.updateProjectionMatrix();
    this.player.controlsLocked = false;
    void this.soundscape.unlockAndStartAmbient(this.scene);
  }

  private startInAppDemo(): void {
    document.getElementById('start-overlay')?.classList.add('hidden');
    document.getElementById('demo-end-overlay')?.classList.add('hidden');
    this.closeDialogue();
    this.player.controlsLocked = true;
    void this.soundscape.unlockAndStartAmbient(this.scene).then(() => {
      this.demo.startLive();
    });
  }

  private bindUiEvents(): void {
    document.getElementById('btn-start-play')?.addEventListener('click', () => this.startFreePlay());
    document.getElementById('btn-start-demo')?.addEventListener('click', () => this.startInAppDemo());
    document.getElementById('btn-open-intro')?.addEventListener('click', () => {
      this.demo.stopLive();
      this.player.controlsLocked = true;
      document.getElementById('start-overlay')?.classList.remove('hidden');
    });

    document.getElementById('btn-demo-play-now')?.addEventListener('click', () => this.startFreePlay());
    document.getElementById('btn-demo-replay')?.addEventListener('click', () => this.startInAppDemo());
    document.getElementById('btn-demo-whatsapp')?.addEventListener('click', () => {
      void exportStoryForWhatsApp(PREINSTALLED_DEMO_STORY);
    });

    document.getElementById('btn-control-mode')?.addEventListener('click', async () => {
      const next = this.player.mode === 'joystick' ? 'camera' : 'joystick';
      await this.player.setMode(next);
      const textEl = document.getElementById('control-mode-text')!;
      const joyZone = document.getElementById('joystick-zone')!;
      const tapHint = document.getElementById('tapwalk-hint')!;

      if (next === 'camera') {
        textEl.textContent = 'Kamera-Schwenk';
        joyZone.classList.add('hidden');
        tapHint.classList.remove('hidden');
      } else {
        textEl.textContent = 'Joystick';
        joyZone.classList.remove('hidden');
        tapHint.classList.add('hidden');
      }
    });

    document.getElementById('btn-audio-mute')?.addEventListener('click', () => {
      const muted = this.soundscape.toggleMute();
      document.getElementById('svg-vol-on')?.classList.toggle('hidden', muted);
      document.getElementById('svg-vol-off')?.classList.toggle('hidden', !muted);
    });

    const z1 = document.getElementById('btn-zoom-1x')!;
    const z2 = document.getElementById('btn-zoom-2x')!;
    z1.addEventListener('click', () => {
      this.zoomLevel = 1;
      z1.classList.add('active');
      z2.classList.remove('active');
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
    });
    z2.addEventListener('click', () => {
      this.zoomLevel = 2;
      z2.classList.add('active');
      z1.classList.remove('active');
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
    });

    document.getElementById('btn-interact-npc')?.addEventListener('click', () => {
      if (this.focusedNpc) {
        this.openCharismaInterview(this.focusedNpc);
      }
    });
    document.getElementById('btn-close-dialogue')?.addEventListener('click', () => this.closeDialogue());

    const shutterBtn = document.getElementById('btn-shutter')!;
    const recDot = document.getElementById('rec-dot')!;
    const recTimer = document.getElementById('rec-timer')!;
    const ringFg = document.getElementById('shutter-ring-progress')!;
    const circumference = 2 * Math.PI * 40;

    this.recorder.setCallbacks(
      (elapsed, ratio) => {
        const secs = Math.floor(elapsed);
        recTimer.textContent = `00:${String(secs).padStart(2, '0')}`;
        ringFg.style.strokeDashoffset = String(circumference * (1 - ratio));
      },
      (rawResult) => {
        shutterBtn.classList.remove('recording');
        recDot.classList.remove('recording');
        recTimer.classList.add('hidden');
        ringFg.style.strokeDashoffset = String(circumference);
        this.soundscape.setRecordingState(false);
        this.editor.open(rawResult);
      },
    );

    shutterBtn.addEventListener('click', async () => {
      await this.soundscape.unlockAndStartAmbient(this.scene);
      if (this.recorder.isRecording) {
        this.recorder.stop();
      } else {
        shutterBtn.classList.add('recording');
        recDot.classList.add('recording');
        recTimer.textContent = '00:00';
        recTimer.classList.remove('hidden');
        this.soundscape.setRecordingState(true);
        this.recorder.start();
      }
    });

    document.getElementById('btn-open-archive')?.addEventListener('click', () => {
      void this.archive.open(0);
    });
  }

  private enterHeadlessDemoCaptureMode(): void {
    this.headlessCaptureMode = true;
    document.getElementById('start-overlay')?.classList.add('hidden');
    document.getElementById('demo-end-overlay')?.classList.add('hidden');
    document.getElementById('cam-topbar')?.classList.add('hidden');
    document.getElementById('cam-bottombar')?.classList.add('hidden');
    document.getElementById('joystick-zone')?.classList.add('hidden');
    document.getElementById('reticle-zone')?.classList.add('hidden');
    const subBox = document.getElementById('subtitle-box')!;
    subBox.style.bottom = '54px';

    let prevT = 0;
    (window as unknown as Record<string, unknown>).__osternDemoStep = (tSec: number) => {
      const dt = Math.max(0.001, tSec - prevT);
      prevT = tSec;
      this.elapsedSec = tSec;
      for (const mx of this.mixers) {
        mx.update(dt);
      }
      this.updateCourtyardDynamicLife(dt, tSec);
      const st = this.demo.evaluateAt(tSec);
      this.demo.applyStateToScene(st);
      const synthSpeaker =
        tSec >= 7.3 && tSec <= 14.7
          ? 'NPC_Messenger'
          : tSec >= 15.0 && tSec <= 21.5
            ? 'NPC_Listener'
            : null;
      this.updateNpcGazeAndFacialLife(
        0.15,
        tSec,
        st.messengerLookAtCam,
        st.listenerLookAtCam,
        synthSpeaker,
      );
      this.updateSubtitleDom(st.subtitle?.speaker ?? null, st.subtitle?.text ?? null);
      this.renderer.render(this.scene, this.camera);
    };
    (window as unknown as Record<string, unknown>).__osternDemoReady = true;
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / Math.max(1, h);

    const isWidescreen = w > h;
    this.baseFov = isWidescreen ? 54 : 64;
    if (!this.demo.isRunning) {
      this.camera.fov = this.zoomLevel === 2 ? 34 : this.baseFov;
    }
    this.camera.updateProjectionMatrix();
  }

  private tick(): void {
    if (this.headlessCaptureMode) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsedSec += dt;
    const nowMs = performance.now();

    for (const mx of this.mixers) {
      mx.update(dt);
    }

    this.updateCourtyardDynamicLife(dt, this.elapsedSec);

    if (this.demo.isRunning) {
      const st = this.demo.updateLive(nowMs, (sp, tx) => this.updateSubtitleDom(sp, tx));
      if (st) {
        this.updateNpcGazeAndFacialLife(
          dt,
          this.elapsedSec,
          st.messengerLookAtCam,
          st.listenerLookAtCam,
        );
      }
    } else {
      this.player.update(dt, this.elapsedSec);
      this.soundscape.update(this.player.position, nowMs);
      this.detectFocusedNpc();
      this.updateNpcGazeAndFacialLife(dt, this.elapsedSec);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new OsternLiveApp();
