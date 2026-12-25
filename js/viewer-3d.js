/**
 * 《碛砂重光》统一 3D 沉浸式修复案台与自由观摩引擎
 * - 3D 案台修复模式：六折经折装《碛砂藏》平展于老红木修复案台，配青瓷浆糊碗、竹笔搁、朱砂印泥盒与铜镇纸；
 *   指针直接在 3D 书面上驱动真实比例的 3D 修复工具（竹柄羊毫排笔 / 铜嘴细雾喷壶 / 竹镊桑皮补纸 / 小号浆糊排笔 / 红木镇纸 / 寿山石方印），
 *   投射真实阴影与 3D 扬尘/水雾/金辉粒子，板结折痕随润湿真实展平！
 * - 3D 自由观摩模式：一键平滑运镜升起，支持 360° 环视缩放、合册封匣 / 折扇立展 / 平铺细览、
 *   以及「侧光鉴帘纹」14° 低角度掠射光鉴赏。
 */

(function () {
  const PANELS = 6;
  const PANEL_W = 1.04;
  const PANEL_H = 3.20;
  const PAPER_THICK = 0.026;
  const COVER_THICK = 0.076;
  const TOTAL_W = PANEL_W * PANELS; // 6.24

  class Qisha3DWorkbench {
    constructor(opts) {
      this.container = opts.container;
      this.workbench = opts.workbench;
      this.onHoverSutra = opts.onHoverSutra || (() => {});

      this.mode = "repair"; // "repair" | "inspect"
      this.foldOpen = 1.0;
      this.targetFoldOpen = 1.0;
      this.lightMode = "warm";
      this.autoSpin = false;

      this.orbit = {
        theta: 0.0,
        phi: 0.56,
        radius: 8.6,
        targetY: -0.22,
        tTheta: 0.0,
        tPhi: 0.56,
        tRadius: 8.6,
        tTargetY: -0.22,
        dragging: false,
        lastX: 0,
        lastY: 0
      };

      this.bookPose = {
        rx: -Math.PI / 2,
        y: 0.07,
        tRx: -Math.PI / 2,
        tY: 0.07
      };

      this.pivots = [];
      this.panelMeshes = [];
      this.paperFrontMat = null;
      this.tools = {};
      this.particlePool = [];
      this.particleCursor = 0;
      this.hoveringSutra = false;
      this.pointerDownOnBook = false;
      this.pendingRepairMove = null;
      this.lastFrameTime = 0;
      this.lastHitWorld = null;
      this.lastHitNormal = null;
      this.pointerVel = { x: 0, z: 0 };
      this.sealStampBounce = 0;

      this.raycaster = null;
      this.pointerNDC = null;
      this.rafId = null;
      this.failed = false;

      this.repairZoomed = false;
      this.activePointers = new Map();
      this.pinch = { active: false, dist: 0, mx: 0, my: 0 };
      this.toolLingerUntil = 0;
      this.lastPortrait = null;
      this.lastAspect = null;
      this.sutraPlane = null;

      this.init();
    }

    init() {
      if (!window.THREE) {
        this.failed = true;
        return;
      }
      const THREE = window.THREE;
      try {
        const w = Math.max(320, this.container.clientWidth || 980);
        const h = Math.max(240, this.container.clientHeight || 720);

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x2a2119);
        this.scene.fog = new THREE.Fog(0x2a2119, 20, 38);

        this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
        this.raycaster = new THREE.Raycaster();
        this.pointerNDC = new THREE.Vector2(-10, -10);
        this.sutraPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08);
        this.lastPortrait = this.isPortrait();
        this.lastAspect = w / h;

        this.renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: "high-performance"
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        this.renderer.setSize(w, h);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.12;
        this.container.appendChild(this.renderer.domElement);

        this.buildLights();
        this.buildDeskAndProps();
        this.buildAccordionBook();
        this.build3DTools();
        this.buildParticlePool();
        this.bindEvents();
        this.setLightingMode("warm");
        this.setMode("repair");

        window.addEventListener("resize", () => this.resize());
        this.animate = this.animate.bind(this);
        this.rafId = requestAnimationFrame(this.animate);
      } catch (err) {
        console.warn("3D workbench init failed:", err);
        this.failed = true;
      }
    }

    loadDataTexture(url, rx = 1, ry = 1) {
      const THREE = window.THREE;
      const tex = new THREE.Texture();
      tex.encoding = THREE.sRGBEncoding;
      if (url) {
        const img = new Image();
        img.onload = () => {
          tex.image = img;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(rx, ry);
          tex.needsUpdate = true;
        };
        img.src = url;
      }
      return tex;
    }

    buildLights() {
      const THREE = window.THREE;
      this.hemiLight = new THREE.HemisphereLight(0xfff1d8, 0x3b2c20, 0.58);
      this.scene.add(this.hemiLight);

      this.keyLight = new THREE.SpotLight(0xffe9c2, 1.95, 28, Math.PI / 3.2, 0.48, 1.15);
      this.keyLight.position.set(3.8, 6.8, 4.2);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.width = 1024;
      this.keyLight.shadow.mapSize.height = 1024;
      this.keyLight.shadow.bias = -0.0006;
      this.scene.add(this.keyLight);

      this.rimLight = new THREE.DirectionalLight(0xc2d4d8, 0.40);
      this.rimLight.position.set(-5.2, 3.0, -3.5);
      this.scene.add(this.rimLight);
    }

    buildDeskAndProps() {
      const THREE = window.THREE;
      const texData = window.QISHA_TEXTURES || {};
      const woodTex = this.loadDataTexture(texData.woodDesk, 2, 2);

      // Large antique rosewood desk surface at y = 0
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(18, 0.5, 13),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.05 })
      );
      desk.position.set(0, -0.25, 0);
      desk.receiveShadow = true;
      this.scene.add(desk);

      // Soft dark-felt conservation mat sitting right on the desk
      const mat = new THREE.Mesh(
        new THREE.BoxGeometry(7.35, 0.036, 4.10),
        new THREE.MeshStandardMaterial({ color: 0x3d352d, roughness: 0.96, metalness: 0.0 })
      );
      mat.position.set(0, 0.018, 0);
      mat.receiveShadow = true;
      this.scene.add(mat);

      // ---- Authentic Museum Desk Props (framed neatly outside the sutra) ----
      this.propsGroup = new THREE.Group();
      this.scene.add(this.propsGroup);

      // Back-left: Celadon wheat-starch paste bowl (青瓷浆糊碗)
      const celadonMat = new THREE.MeshStandardMaterial({ color: 0x7a9b8e, roughness: 0.22, metalness: 0.06 });
      const pasteBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.24, 0.24, 28), celadonMat);
      pasteBowl.position.set(-3.15, 0.12, -2.55);
      pasteBowl.castShadow = true;
      pasteBowl.receiveShadow = true;
      this.propsGroup.add(pasteBowl);

      const pasteFill = new THREE.Mesh(
        new THREE.CircleGeometry(0.35, 24),
        new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.28 })
      );
      pasteFill.rotation.x = -Math.PI / 2;
      pasteFill.position.set(-3.15, 0.225, -2.55);
      this.propsGroup.add(pasteFill);

      // Back-left: Bamboo brush rest (竹笔搁)
      const bambooMat = new THREE.MeshStandardMaterial({ color: 0xb99156, roughness: 0.62 });
      const rest = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.16), bambooMat);
      rest.position.set(-1.95, 0.04, -2.52);
      rest.castShadow = true;
      rest.receiveShadow = true;
      this.propsGroup.add(rest);

      // Back-right: Open cinnabar ink-paste box (朱砂印泥盒)
      const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x4b2a1c, roughness: 0.38, metalness: 0.08 });
      const inkBox = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 28), lacquerMat);
      inkBox.position.set(3.05, 0.07, -2.55);
      inkBox.castShadow = true;
      inkBox.receiveShadow = true;
      this.propsGroup.add(inkBox);

      const cinnabar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.06, 24),
        new THREE.MeshStandardMaterial({ color: 0xb23226, roughness: 0.55 })
      );
      cinnabar.position.set(3.05, 0.13, -2.55);
      this.propsGroup.add(cinnabar);

      // Open lid beside box
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 28), lacquerMat);
      lid.position.set(3.75, 0.035, -2.42);
      lid.castShadow = true;
      this.propsGroup.add(lid);

      // Back-right: Small brass paperweight (小铜镇纸)
      const brass = new THREE.Mesh(
        new THREE.BoxGeometry(1.30, 0.09, 0.19),
        new THREE.MeshStandardMaterial({ color: 0xb88e48, roughness: 0.32, metalness: 0.72 })
      );
      brass.position.set(1.80, 0.045, -2.55);
      brass.rotation.y = 0.05;
      brass.castShadow = true;
      brass.receiveShadow = true;
      this.propsGroup.add(brass);
    }

    buildAccordionBook() {
      const THREE = window.THREE;
      const texData = window.QISHA_TEXTURES || {};

      this.liveTexture = new THREE.CanvasTexture(this.workbench.cleanCanvas);
      this.liveTexture.encoding = THREE.sRGBEncoding;
      this.liveTexture.minFilter = THREE.LinearFilter;
      this.liveTexture.magFilter = THREE.LinearFilter;
      this.liveTexture.generateMipmaps = false;

      const normalTex = new THREE.Texture();
      if (texData.paperNormal) {
        const nImg = new Image();
        nImg.onload = () => {
          normalTex.image = nImg;
          normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
          normalTex.needsUpdate = true;
        };
        nImg.src = texData.paperNormal;
      }

      const brocadeTex = this.loadDataTexture(texData.brocadeCover, 1, 1);
      const edgePaperMat = new THREE.MeshStandardMaterial({ color: 0xd9c298, roughness: 0.92, metalness: 0 });
      const backPaperMat = new THREE.MeshStandardMaterial({
        color: 0xe0caa2, roughness: 0.90, metalness: 0,
        normalMap: normalTex, normalScale: new THREE.Vector2(0.55, 0.55)
      });
      const brocadeMat = new THREE.MeshStandardMaterial({ map: brocadeTex, roughness: 0.78, metalness: 0.08 });
      const coverWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.62, metalness: 0.08 });

      // Single shared front material + texture across all 6 accordion panels (6x less GPU upload!)
      this.paperFrontMat = new THREE.MeshStandardMaterial({
        map: this.liveTexture,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.36, 0.36),
        roughness: 0.88,
        metalness: 0.01
      });

      this.bookRoot = new THREE.Group();
      this.scene.add(this.bookRoot);

      let parent = this.bookRoot;
      this.pivots = [];
      this.panelMeshes = [];

      for (let i = 0; i < PANELS; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(i === 0 ? 0 : PANEL_W, 0, 0);
        parent.add(pivot);
        this.pivots.push(pivot);

        const geom = new THREE.BoxGeometry(PANEL_W, PANEL_H, PAPER_THICK);
        const uvAttr = geom.attributes.uv;
        const normAttr = geom.attributes.normal;
        const u0 = i / PANELS;
        const u1 = (i + 1) / PANELS;
        for (let v = 0; v < uvAttr.count; v++) {
          if (normAttr.getZ(v) > 0.5) {
            uvAttr.setX(v, u0 + uvAttr.getX(v) * (u1 - u0));
          }
        }
        uvAttr.needsUpdate = true;

        const mesh = new THREE.Mesh(
          geom,
          [edgePaperMat, edgePaperMat, edgePaperMat, edgePaperMat, this.paperFrontMat, backPaperMat]
        );
        mesh.position.set(PANEL_W / 2, 0, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.panelIndex = i;
        pivot.add(mesh);
        this.panelMeshes.push(mesh);

        if (i === 0) {
          const frontCover = new THREE.Mesh(
            new THREE.BoxGeometry(PANEL_W + 0.08, PANEL_H + 0.14, COVER_THICK),
            [coverWoodMat, coverWoodMat, coverWoodMat, coverWoodMat, coverWoodMat, brocadeMat]
          );
          frontCover.position.set(PANEL_W / 2 - 0.02, 0, -(PAPER_THICK / 2 + COVER_THICK / 2 + 0.002));
          frontCover.castShadow = true;
          frontCover.receiveShadow = true;
          pivot.add(frontCover);
        }
        if (i === PANELS - 1) {
          const backCover = new THREE.Mesh(
            new THREE.BoxGeometry(PANEL_W + 0.08, PANEL_H + 0.14, COVER_THICK),
            [coverWoodMat, coverWoodMat, coverWoodMat, coverWoodMat, coverWoodMat, brocadeMat]
          );
          backCover.position.set(PANEL_W / 2 + 0.02, 0, -(PAPER_THICK / 2 + COVER_THICK / 2 + 0.002));
          backCover.castShadow = true;
          backCover.receiveShadow = true;
          pivot.add(backCover);
        }

        parent = pivot;
      }
    }

    build3DTools() {
      const THREE = window.THREE;
      this.toolAnchor = new THREE.Group();
      this.toolAnchor.visible = false;
      this.scene.add(this.toolAnchor);

      const bambooMat = new THREE.MeshStandardMaterial({ color: 0xc29c5e, roughness: 0.58 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x563524, roughness: 0.42 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xb99044, roughness: 0.30, metalness: 0.78 });
      const bristleMat = new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.92 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd4b68c, roughness: 0.35, metalness: 0.05 });
      const celadonMat = new THREE.MeshStandardMaterial({ color: 0x4b746a, roughness: 0.28, metalness: 0.12 });

      // 1. 竹柄羊毫排笔 (brush)
      const brush = new THREE.Group();
      const bTip = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.08), bristleMat);
      bTip.position.y = 0.12;
      const bFerrule = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.11), brassMat);
      bFerrule.position.y = 0.28;
      const bHandle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.09), bambooMat);
      bHandle.position.y = 0.78;
      [bTip, bFerrule, bHandle].forEach((m) => { m.castShadow = true; brush.add(m); });
      brush.rotation.x = 0.35;
      this.tools.brush = brush;

      // 2. 铜嘴细雾喷壶 (sprayer)
      const sprayer = new THREE.Group();
      const sNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.075, 0.26, 16), brassMat);
      sNozzle.position.y = 0.28;
      const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.56, 20), celadonMat);
      sBody.position.y = 0.68;
      const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), brassMat);
      sCap.position.y = 0.98;
      [sNozzle, sBody, sCap].forEach((m) => { m.castShadow = true; sprayer.add(m); });
      sprayer.rotation.x = 0.28;
      this.tools.sprayer = sprayer;

      // 3. 竹镊子夹桑皮补纸 (tweezers)
      const tweezers = new THREE.Group();
      const patch = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.015, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xe8d5ad, roughness: 0.9 })
      );
      patch.position.y = 0.08;
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, 0.025), bambooMat);
      leg1.position.set(-0.04, 0.52, 0);
      leg1.rotation.z = -0.08;
      const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, 0.025), bambooMat);
      leg2.position.set(0.04, 0.52, 0);
      leg2.rotation.z = 0.08;
      [patch, leg1, leg2].forEach((m) => { m.castShadow = true; tweezers.add(m); });
      tweezers.rotation.x = 0.36;
      this.tools.tweezers = tweezers;

      // 4. 小号浆糊排笔 (pasteBrush)
      const pasteBrush = new THREE.Group();
      const pTip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.26, 16), bristleMat);
      pTip.position.y = 0.13;
      const pFer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16), brassMat);
      pFer.position.y = 0.30;
      const pHan = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.92, 16), bambooMat);
      pHan.position.y = 0.80;
      [pTip, pFer, pHan].forEach((m) => { m.castShadow = true; pasteBrush.add(m); });
      pasteBrush.rotation.x = 0.32;
      this.tools.pasteBrush = pasteBrush;

      // 5. 红木镇纸压板 (weight)
      const weight = new THREE.Group();
      const wBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.36), darkWoodMat);
      wBase.position.y = 0.08;
      const wTrim = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.03, 0.38), brassMat);
      wTrim.position.y = 0.16;
      const wKnob = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.16), darkWoodMat);
      wKnob.position.y = 0.25;
      [wBase, wTrim, wKnob].forEach((m) => { m.castShadow = true; weight.add(m); });
      this.tools.weight = weight;

      // 6. 寿山石雕方印 (seal)
      const seal = new THREE.Group();
      const stBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.42), stoneMat);
      stBody.position.y = 0.40;
      const stInk = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.08, 0.43), new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.5 }));
      stInk.position.y = 0.04;
      const stTop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), stoneMat);
      stTop.position.y = 0.82;
      [stBody, stInk, stTop].forEach((m) => { m.castShadow = true; seal.add(m); });
      this.tools.seal = seal;

      Object.values(this.tools).forEach((g) => {
        g.visible = false;
        this.toolAnchor.add(g);
      });
    }

    buildParticlePool() {
      const THREE = window.THREE;
      const sharedGeo = new THREE.SphereGeometry(1, 6, 6);
      this.particlePool = [];
      for (let i = 0; i < 48; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xd2bd98, transparent: true, opacity: 0 });
        const mesh = new THREE.Mesh(sharedGeo, mat);
        mesh.visible = false;
        this.scene.add(mesh);
        this.particlePool.push({
          mesh,
          active: false,
          vx: 0,
          vy: 0,
          vz: 0,
          life: 0,
          maxOpacity: 0.8
        });
      }
    }

    emit3DParticle(cx, cy, kind) {
      if (!this.scene || !this.particlePool.length) return;
      const worldPt = this.canvasToWorld(cx, cy);
      if (!worldPt) return;
      const color = kind === "mist" ? 0xeaf6f4 : kind === "gold" ? 0xf0c96d : 0xd2bd98;
      const size = kind === "mist" ? 0.055 : kind === "gold" ? 0.036 : 0.028;
      const maxOpacity = kind === "mist" ? 0.42 : 0.85;
      const count = kind === "mist" ? 2 : 1;
      for (let i = 0; i < count; i++) {
        let slot = null;
        for (let k = 0; k < this.particlePool.length; k++) {
          const idx = (this.particleCursor + k) % this.particlePool.length;
          if (!this.particlePool[idx].active) {
            slot = this.particlePool[idx];
            this.particleCursor = (idx + 1) % this.particlePool.length;
            break;
          }
        }
        if (!slot) {
          slot = this.particlePool[this.particleCursor];
          this.particleCursor = (this.particleCursor + 1) % this.particlePool.length;
        }
        slot.active = true;
        slot.life = 1.0;
        slot.maxOpacity = maxOpacity;
        slot.vx = (Math.random() - 0.5) * 0.012;
        slot.vy = kind === "mist" ? 0.008 + Math.random() * 0.012 : 0.014 + Math.random() * 0.016;
        slot.vz = (Math.random() - 0.5) * 0.012;
        slot.mesh.position.set(
          worldPt.x + (Math.random() - 0.5) * 0.36,
          worldPt.y + 0.08,
          worldPt.z + (Math.random() - 0.5) * 0.28
        );
        slot.mesh.scale.setScalar(size);
        slot.mesh.material.color.setHex(color);
        slot.mesh.material.opacity = maxOpacity;
        slot.mesh.visible = true;
      }
    }

    canvasToWorld(cx, cy) {
      if (!this.bookRoot) return null;
      const nx = cx / 1200; // 0..1
      const ny = cy / 760;  // 0..1
      const localX = nx * TOTAL_W;
      const localY = (0.5 - ny) * PANEL_H;
      const pt = new window.THREE.Vector3(localX, localY, PAPER_THICK / 2 + 0.02);
      this.bookRoot.updateMatrixWorld(true);
      pt.applyMatrix4(this.bookRoot.matrixWorld);
      return pt;
    }

    isPortrait() {
      return Boolean(this.camera && this.camera.aspect < 0.95);
    }

    computeFitRadius(baseRadius, spanWidth) {
      const targetFov = this.isPortrait() ? 44 : 36;
      if (this.camera && this.camera.fov !== targetFov) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      if (!this.isPortrait()) return baseRadius;
      const tanHalfV = Math.tan(window.THREE.MathUtils.degToRad(this.camera.fov / 2));
      const tanHalfH = tanHalfV * Math.max(0.35, this.camera.aspect);
      return Math.max(baseRadius, (spanWidth * 0.54) / tanHalfH);
    }

    applyModeCamera() {
      if (!this.camera) return;
      if (this.mode === "repair") {
        const baseR = this.computeFitRadius(8.6, 6.55);
        this.bookPose.tRx = -Math.PI / 2;
        this.bookPose.tY = 0.08;
        this.orbit.tTheta = 0.0;
        this.orbit.tPhi = this.isPortrait() ? 0.44 : 0.56;
        this.orbit.tRadius = this.repairZoomed ? Math.max(5.8, baseR * 0.62) : baseR;
        this.orbit.tTargetY = this.isPortrait() ? -0.10 : -0.22;
      } else {
        if (this.targetFoldOpen > 0.88) {
          this.bookPose.tRx = -Math.PI / 2;
          this.bookPose.tY = 0.08;
          this.orbit.tPhi = this.isPortrait() ? 0.50 : 0.62;
          this.orbit.tTargetY = -0.10;
          this.orbit.tRadius = this.computeFitRadius(8.6, 6.55);
        } else {
          this.bookPose.tRx = -0.05;
          this.bookPose.tY = 1.66;
          this.orbit.tPhi = 1.06;
          this.orbit.tTargetY = 1.56;
          this.orbit.tRadius = this.targetFoldOpen < 0.15
            ? this.computeFitRadius(6.8, 2.8)
            : this.computeFitRadius(8.2, 4.9);
        }
      }
    }

    toggleRepairZoom() {
      if (this.mode !== "repair") return false;
      this.repairZoomed = !this.repairZoomed;
      this.applyModeCamera();
      return this.repairZoomed;
    }

    setMode(mode) {
      this.mode = mode === "inspect" ? "inspect" : "repair";
      this.workbench.setShowGuides(this.mode === "repair");
      if (this.mode === "repair") {
        this.targetFoldOpen = 1.0;
        this.autoSpin = false;
        this.applyModeCamera();
        this.renderer.domElement.style.cursor = "default";
      } else {
        this.repairZoomed = false;
        this.pendingRepairMove = null;
        this.toolAnchor.visible = false;
        this.targetFoldOpen = 0.62;
        this.orbit.tTheta = 0.36;
        this.applyModeCamera();
        this.renderer.domElement.style.cursor = "grab";
      }
    }

    setFoldPreset(val) {
      this.targetFoldOpen = Math.max(0, Math.min(1, Number(val)));
      if (this.mode === "inspect") {
        this.applyModeCamera();
      }
    }

    setLightingMode(mode) {
      this.lightMode = mode;
      if (!this.keyLight) return;
      if (mode === "raking") {
        this.hemiLight.intensity = 0.30;
        this.keyLight.color.setHex(0xffe0aa);
        this.keyLight.intensity = 2.65;
        this.keyLight.position.set(-6.0, 1.15, 2.1);
        this.rimLight.intensity = 0.25;
        if (this.paperFrontMat) this.paperFrontMat.normalScale.set(0.92, 0.92);
      } else if (mode === "day") {
        this.hemiLight.intensity = 0.88;
        this.keyLight.color.setHex(0xfffaf2);
        this.keyLight.intensity = 1.25;
        this.keyLight.position.set(2.2, 7.2, 4.8);
        this.rimLight.intensity = 0.55;
        if (this.paperFrontMat) this.paperFrontMat.normalScale.set(0.24, 0.24);
      } else {
        this.hemiLight.intensity = 0.58;
        this.keyLight.color.setHex(0xffe9c2);
        this.keyLight.intensity = 1.92;
        this.keyLight.position.set(3.8, 6.8, 4.2);
        this.rimLight.intensity = 0.42;
        if (this.paperFrontMat) this.paperFrontMat.normalScale.set(0.36, 0.36);
      }
    }

    setAutoSpin(on) {
      this.autoSpin = Boolean(on);
    }

    triggerStampBounce() {
      this.sealStampBounce = 1.0;
    }

    raycastBook(clientX, clientY, allowPlaneFallback = false) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.panelMeshes, false);
      if (hits.length) {
        const hit = hits[0];
        const pi = hit.object.userData.panelIndex;
        if (pi !== undefined && hit.uv) {
          // BoxGeometry front-face UVs are already remapped into global [0..1] atlas coordinates
          const cx = hit.uv.x * 1200;
          const cy = (1 - hit.uv.y) * 760;
          return { point: hit.point, cx, cy };
        }
      }
      if (allowPlaneFallback && this.mode === "repair" && this.sutraPlane && this.bookRoot) {
        const pt = new window.THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.sutraPlane, pt)) {
          this.bookRoot.updateMatrixWorld(true);
          const inv = new window.THREE.Matrix4().copy(this.bookRoot.matrixWorld).invert();
          const local = pt.clone().applyMatrix4(inv);
          if (
            local.x >= -0.65 &&
            local.x <= TOTAL_W + 0.65 &&
            local.y >= -PANEL_H / 2 - 0.65 &&
            local.y <= PANEL_H / 2 + 0.65
          ) {
            const cx = Math.max(0, Math.min(1200, (local.x / TOTAL_W) * 1200));
            const cy = Math.max(0, Math.min(760, (0.5 - local.y / PANEL_H) * 760));
            return { point: pt, cx, cy };
          }
        }
      }
      return null;
    }

    getPinchMetrics() {
      const pts = Array.from(this.activePointers.values());
      if (pts.length < 2) return null;
      const a = pts[0];
      const b = pts[1];
      return {
        dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        mx: (a.x + b.x) * 0.5,
        my: (a.y + b.y) * 0.5
      };
    }

    bindEvents() {
      const dom = this.renderer.domElement;

      dom.addEventListener("pointerdown", (e) => {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        if (e.pointerType === "touch" && dom.setPointerCapture) {
          try { dom.setPointerCapture(e.pointerId); } catch (_) {}
        }

        if (this.activePointers.size >= 2) {
          this.pointerDownOnBook = false;
          this.orbit.dragging = false;
          const m = this.getPinchMetrics();
          if (m) {
            this.pinch = { active: true, dist: m.dist, mx: m.mx, my: m.my };
          }
          return;
        }

        if (this.mode === "repair") {
          const isTouch = e.pointerType === "touch";
          const hit = this.raycastBook(e.clientX, e.clientY, isTouch);
          if (hit) {
            this.pointerDownOnBook = true;
            this.hoveringSutra = true;
            this.toolLingerUntil = performance.now() + 550;
            this.lastHitWorld = hit.point.clone();
            this.workbench.interactAt(hit.cx, hit.cy, true, true, isTouch);
            return;
          }
        }
        this.orbit.dragging = true;
        this.orbit.lastX = e.clientX;
        this.orbit.lastY = e.clientY;
        dom.style.cursor = "grabbing";
      });

      window.addEventListener("pointermove", (e) => {
        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        }

        if (this.activePointers.size >= 2) {
          const m = this.getPinchMetrics();
          if (m && this.pinch.active) {
            const dDist = m.dist - this.pinch.dist;
            const dMx = m.mx - this.pinch.mx;
            const dMy = m.my - this.pinch.my;
            this.orbit.tRadius = Math.max(3.2, Math.min(16.8, this.orbit.tRadius - dDist * 0.032));
            this.orbit.tTheta -= dMx * 0.0055;
            this.orbit.tPhi = Math.max(0.30, Math.min(1.50, this.orbit.tPhi - dMy * 0.0045));
            this.pinch.dist = m.dist;
            this.pinch.mx = m.mx;
            this.pinch.my = m.my;
          }
          return;
        }

        if (this.orbit.dragging) {
          const dx = e.clientX - this.orbit.lastX;
          const dy = e.clientY - this.orbit.lastY;
          this.orbit.lastX = e.clientX;
          this.orbit.lastY = e.clientY;
          this.orbit.tTheta -= dx * 0.008;
          this.orbit.tPhi = Math.max(0.32, Math.min(1.50, this.orbit.tPhi - dy * 0.006));
          return;
        }

        if (this.mode === "repair") {
          const isTouch = e.pointerType === "touch";
          if (isTouch && !this.pointerDownOnBook) return;
          // Coalesce high-frequency pointermove events to 1 raycast + canvas stroke per animation frame
          this.pendingRepairMove = { x: e.clientX, y: e.clientY, isTouch };
        }
      });

      const handlePointerEnd = (e) => {
        this.activePointers.delete(e.pointerId);
        if (this.activePointers.size < 2) {
          this.pinch.active = false;
        }
        if (this.activePointers.size === 0) {
          this.pointerDownOnBook = false;
          this.orbit.dragging = false;
          this.pendingRepairMove = null;
          if (e.pointerType === "touch") {
            this.hoveringSutra = false;
          }
          if (this.mode === "inspect") dom.style.cursor = "grab";
        }
      };

      window.addEventListener("pointerup", handlePointerEnd);
      window.addEventListener("pointercancel", handlePointerEnd);

      dom.addEventListener("wheel", (e) => {
        e.preventDefault();
        this.orbit.tRadius = Math.max(3.2, Math.min(16.8, this.orbit.tRadius + e.deltaY * 0.004));
      }, { passive: false });
    }

    applyFoldAndBuckle(openAmount) {
      const health = this.workbench.getCreaseHealth();
      const maxBend = Math.PI * 0.94;
      const baseAngle = (1 - openAmount) * maxBend;

      this.pivots.forEach((p, i) => {
        if (i === 0) {
          p.rotation.y = this.mode === "repair" ? 0 : -baseAngle * 0.45;
        } else {
          // Real 3D physical crease buckling strictly ABOVE the felt mat (never clips below y=0!)
          const buckle = this.mode === "repair"
            ? (health[i - 1] || 0) * (i % 2 === 1 ? -0.14 : 0.14)
            : 0;
          // Negative-first zigzag puts ALL sutra faces inward and BOTH indigo Song brocade covers outward!
          const hinge = i % 2 === 1 ? -baseAngle : baseAngle;
          p.rotation.y = hinge + buckle;
        }
      });

      // True center-of-geometry so zigzag accordion stays dead-center at every fold angle (X and Z)
      let lx = 0;
      let lz = 0;
      let angle = 0;
      let sumX = 0;
      let sumZ = 0;
      for (let i = 0; i < PANELS; i++) {
        angle += this.pivots[i].rotation.y;
        const dx = Math.cos(angle) * PANEL_W;
        const dz = -Math.sin(angle) * PANEL_W;
        sumX += lx + dx * 0.5;
        sumZ += lz + dz * 0.5;
        lx += dx;
        lz += dz;
      }
      const cx = sumX / PANELS;
      const cz = sumZ / PANELS;
      this.bookRoot.position.x = -cx;
      this.bookRoot.position.y = this.bookPose.y;
      this.bookRoot.position.z = this.mode === "repair" ? 0 : -cz * Math.cos(this.bookPose.rx);
      this.bookRoot.rotation.x = this.bookPose.rx;
    }

    updateToolVisual() {
      if (this.mode !== "repair") {
        this.toolAnchor.visible = false;
        return;
      }
      const toolType = this.workbench.getActiveToolType();
      const demo = this.workbench.getDemoCursor();
      let pos = null;
      let pressing = this.pointerDownOnBook;

      if (demo.active) {
        pos = this.canvasToWorld(demo.x, demo.y);
        pressing = demo.pressing;
      } else if ((this.hoveringSutra || performance.now() < this.toolLingerUntil) && this.lastHitWorld) {
        pos = this.lastHitWorld;
      }

      if (!pos || toolType === "none") {
        this.toolAnchor.visible = false;
        return;
      }

      this.toolAnchor.visible = true;
      Object.entries(this.tools).forEach(([k, g]) => {
        g.visible = k === toolType;
      });

      const pressOffset = this.isPortrait() ? (pressing ? 0.03 : 0.15) : (pressing ? 0.01 : 0.14);
      const bounceOffset = toolType === "seal" ? this.sealStampBounce * 0.18 : 0;
      this.sealStampBounce = Math.max(0, this.sealStampBounce - 0.08);
      this.toolAnchor.position.set(pos.x, pos.y + pressOffset + (toolType === "seal" ? 0.02 - bounceOffset * 0.5 : 0), pos.z);
      this.toolAnchor.rotation.z = Math.max(-0.24, Math.min(0.24, -this.pointerVel.x * 1.4));
      this.pointerVel.x *= 0.82;
      this.pointerVel.z *= 0.82;
    }

    resize() {
      if (!this.renderer || !this.camera) return;
      const w = Math.max(240, this.container.clientWidth);
      const h = Math.max(200, this.container.clientHeight);
      const nextAspect = w / h;
      this.camera.aspect = nextAspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      const nowPortrait = this.isPortrait();
      if (this.lastPortrait !== nowPortrait || this.lastAspect === null || Math.abs(this.lastAspect - nextAspect) > 0.05) {
        this.lastPortrait = nowPortrait;
        this.lastAspect = nextAspect;
        this.applyModeCamera();
      }
    }

    animate(now) {
      this.rafId = requestAnimationFrame(this.animate);
      if (this.failed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - (this.lastFrameTime || now)) / 1000));
      this.lastFrameTime = now;
      const dtScale = dt * 60;

      // 0. Process coalesced pointermove at most once per frame
      if (this.mode === "repair" && this.pendingRepairMove) {
        const mv = this.pendingRepairMove;
        this.pendingRepairMove = null;
        const hit = this.raycastBook(mv.x, mv.y, mv.isTouch);
        if (hit) {
          this.hoveringSutra = true;
          this.toolLingerUntil = now + 450;
          if (this.lastHitWorld) {
            this.pointerVel.x = hit.point.x - this.lastHitWorld.x;
            this.pointerVel.z = hit.point.z - this.lastHitWorld.z;
          }
          this.lastHitWorld = hit.point.clone();
          if (!mv.isTouch) this.renderer.domElement.style.cursor = "none";
          this.workbench.interactAt(hit.cx, hit.cy, false, this.pointerDownOnBook, mv.isTouch);
        } else if (!mv.isTouch) {
          this.hoveringSutra = false;
          this.renderer.domElement.style.cursor = "grab";
        }
      }

      // 1. Refresh offscreen restoration canvas on demand and upload ONE shared texture only when changed
      const textureChanged = this.workbench.updateFrame(now);
      if (textureChanged && this.liveTexture) {
        this.liveTexture.needsUpdate = true;
      }

      // 2. Frame-rate-independent smooth damping for camera, fold, and book pose
      if (this.mode === "inspect" && this.autoSpin && !this.orbit.dragging) {
        this.orbit.tTheta += 0.27 * dt;
      }
      const k = 1 - Math.exp(-9.5 * dt);
      this.orbit.theta += (this.orbit.tTheta - this.orbit.theta) * k;
      this.orbit.phi += (this.orbit.tPhi - this.orbit.phi) * k;
      this.orbit.radius += (this.orbit.tRadius - this.orbit.radius) * k;
      this.orbit.targetY += (this.orbit.tTargetY - this.orbit.targetY) * k;
      this.foldOpen += (this.targetFoldOpen - this.foldOpen) * k;
      this.bookPose.rx += (this.bookPose.tRx - this.bookPose.rx) * k;
      this.bookPose.y += (this.bookPose.tY - this.bookPose.y) * k;

      this.applyFoldAndBuckle(this.foldOpen);
      this.updateToolVisual();

      // 3. Update pooled 3D particles (zero GC allocations)
      for (let i = 0; i < this.particlePool.length; i++) {
        const p = this.particlePool[i];
        if (!p.active) continue;
        p.mesh.position.x += p.vx * dtScale;
        p.mesh.position.y += p.vy * dtScale;
        p.mesh.position.z += p.vz * dtScale;
        p.life -= 0.025 * dtScale;
        if (p.life <= 0) {
          p.active = false;
          p.mesh.visible = false;
        } else {
          p.mesh.material.opacity = Math.max(0, p.life * p.maxOpacity);
        }
      }

      const r = this.orbit.radius;
      this.camera.position.set(
        r * Math.sin(this.orbit.phi) * Math.sin(this.orbit.theta),
        r * Math.cos(this.orbit.phi) + this.orbit.targetY,
        r * Math.sin(this.orbit.phi) * Math.cos(this.orbit.theta)
      );
      this.camera.lookAt(0, this.orbit.targetY, 0);

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.Qisha3DWorkbench = Qisha3DWorkbench;
})();
