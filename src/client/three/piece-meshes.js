import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { squareToPosition } from "./coordinates.js";

const PIECE_HEIGHTS = {
  p: 0.72,
  n: 0.88,
  b: 0.96,
  r: 0.92,
  q: 1.08,
  k: 1.18
};

const PIECE_NAMES = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king"
};

export class PieceMeshes {
  constructor(scene) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.group = new THREE.Group();
    this.meshes = new Map();
    scene.add(this.group);
  }

  async renderBoard(board, themesByColor) {
    this.clear();

    const jobs = [];
    for (let rankIndex = 0; rankIndex < board.length; rankIndex += 1) {
      for (let fileIndex = 0; fileIndex < board[rankIndex].length; fileIndex += 1) {
        const piece = board[rankIndex][fileIndex];
        if (!piece) {
          continue;
        }

        const square = `${"abcdefgh"[fileIndex]}${8 - rankIndex}`;
        jobs.push(this.addPiece(square, piece, themesByColor[piece.color]));
      }
    }

    await Promise.all(jobs);
  }

  clear() {
    for (const mesh of this.meshes.values()) {
      this.group.remove(mesh);
    }
    this.meshes.clear();
  }

  async addPiece(square, piece, theme) {
    const mesh = await this.createPiece(piece, theme);
    const position = squareToPosition(square);
    mesh.position.set(position.x, 0.12, position.z);
    mesh.userData.square = square;
    mesh.userData.piece = piece;
    mesh.traverse((child) => {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData.square = square;
    });
    this.meshes.set(square, mesh);
    this.group.add(mesh);
  }

  removePiece(square) {
    const mesh = this.meshes.get(square);
    if (!mesh) {
      return;
    }

    this.group.remove(mesh);
    this.meshes.delete(square);
  }

  movePiece(from, to) {
    const mesh = this.meshes.get(from);
    if (!mesh) {
      return null;
    }

    this.meshes.delete(from);
    this.meshes.set(to, mesh);
    mesh.userData.square = to;
    mesh.traverse((child) => {
      child.userData.square = to;
    });
    return mesh;
  }

  getClickablePieces() {
    const meshes = [];
    for (const mesh of this.meshes.values()) {
      mesh.traverse((child) => {
        if (child.isMesh) {
          meshes.push(child);
        }
      });
    }
    return meshes;
  }

  async createPiece(piece, theme) {
    const loaded = await this.tryLoadModel(piece, theme);
    if (loaded) {
      return loaded;
    }

    return this.createFallbackPiece(piece, theme);
  }

  async tryLoadModel(piece, theme) {
    const pieceName = PIECE_NAMES[piece.type];
    const url = `${theme.modelBasePath}/${pieceName}.glb`;

    try {
      const response = await fetch(url, { method: "HEAD" });
      if (!response.ok) {
        return null;
      }
    } catch {
      return null;
    }

    return new Promise((resolve) => {
      this.loader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          model.scale.setScalar(0.62);
          this.applyColor(model, piece, theme);
          resolve(model);
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  createFallbackPiece(piece, theme) {
    const group = new THREE.Group();
    const materials = this.createMaterials(piece, theme);
    const height = PIECE_HEIGHTS[piece.type];

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.16, 20), materials.side);
    base.position.y = 0.08;
    group.add(base);

    if (theme.id === "godzilla") {
      this.addGodzillaBody(group, height, materials, piece);
    } else if (theme.id === "capybara") {
      this.addCapybaraBody(group, height, materials, piece);
    } else {
      this.addKingKongBody(group, height, materials, piece);
    }

    const marker = this.createMarker(piece.type, materials.accent);
    marker.position.y = height + 0.82;
    group.add(marker);

    group.rotation.y = piece.color === "w" ? Math.PI : 0;
    group.userData.idleSeed = Math.random() * Math.PI * 2;
    return group;
  }

  createMaterials(piece, theme) {
    return {
      body: new THREE.MeshStandardMaterial({
      color: piece.color === "w" ? theme.lightColor : theme.darkColor,
      roughness: 0.62,
      metalness: 0.08
      }),
      side: new THREE.MeshStandardMaterial({
        color: piece.color === "w" ? 0xf2e1c8 : 0x1f1a16,
        roughness: 0.78,
        metalness: 0.02
      }),
      accent: new THREE.MeshStandardMaterial({
        color: theme.accentColor,
        roughness: 0.55,
        metalness: 0.05
      }),
      eye: new THREE.MeshBasicMaterial({ color: 0x070707 }),
      tooth: new THREE.MeshStandardMaterial({ color: 0xf8f3e8, roughness: 0.35 }),
      glow: new THREE.MeshStandardMaterial({
        color: 0x87ffbe,
        emissive: 0x1f8f4f,
        emissiveIntensity: 0.55,
        roughness: 0.35
      })
    };
  }

  addKingKongBody(group, height, materials, piece) {
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, height * 0.62, 10, 18), materials.body);
    chest.scale.set(1.12, 1, 0.78);
    chest.position.y = height * 0.46 + 0.18;
    group.add(chest);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), materials.side);
    belly.scale.set(1.0, 0.78, 0.35);
    belly.position.set(0, height * 0.48 + 0.08, -0.25);
    group.add(belly);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), materials.body);
    head.scale.set(1.1, 0.88, 0.95);
    head.position.set(0, height + 0.34, -0.03);
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), materials.side);
    muzzle.scale.set(1.25, 0.72, 0.82);
    muzzle.position.set(0, height + 0.27, -0.22);
    group.add(muzzle);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.08), materials.side);
    brow.position.set(0, height + 0.42, -0.2);
    group.add(brow);

    const leftArm = this.limb(0.13, height * 0.74, materials.body);
    leftArm.position.set(-0.39, height * 0.53, -0.02);
    leftArm.rotation.z = -0.25;
    group.add(leftArm);

    const rightArm = this.limb(0.13, height * 0.74, materials.body);
    rightArm.position.set(0.39, height * 0.53, -0.02);
    rightArm.rotation.z = 0.25;
    group.add(rightArm);

    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), materials.side);
    leftHand.position.set(-0.46, height * 0.18, -0.06);
    const rightHand = leftHand.clone();
    rightHand.position.x = 0.46;
    group.add(leftHand, rightHand);

    const ears = this.pair(new THREE.SphereGeometry(0.08, 10, 8), materials.body, 0.2, height + 0.39, 0.01);
    ears.left.scale.set(0.72, 1, 0.5);
    ears.right.scale.copy(ears.left.scale);
    group.add(ears.left, ears.right);

    const eyes = this.createEyes(materials.eye, 0.06);
    eyes.position.set(0, height + 0.39, -0.23);
    group.add(eyes);

    if (piece.type === "k" || piece.type === "q") {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 18), materials.accent);
      crown.position.y = height + 0.55;
      crown.rotation.x = Math.PI / 2;
      group.add(crown);
    }
  }

  addGodzillaBody(group, height, materials, piece) {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, height * 0.78, 10, 18), materials.body);
    body.scale.set(0.92, 1, 1.08);
    body.position.y = height * 0.48 + 0.16;
    group.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.42), materials.body);
    head.position.set(0, height + 0.28, -0.08);
    group.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.24), materials.body);
    snout.position.set(0, height + 0.24, -0.36);
    group.add(snout);

    const tail = this.limb(0.09, 0.7, materials.body);
    tail.position.set(0, height * 0.28, 0.42);
    tail.rotation.x = 1.08;
    group.add(tail);

    const leftLeg = this.limb(0.11, 0.38, materials.body);
    leftLeg.position.set(-0.18, 0.34, -0.03);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.18;
    group.add(leftLeg, rightLeg);

    const leftArm = this.limb(0.06, 0.4, materials.body);
    leftArm.position.set(-0.28, height * 0.62, -0.13);
    leftArm.rotation.z = -0.6;
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.28;
    rightArm.rotation.z = 0.6;
    group.add(leftArm, rightArm);

    for (let index = 0; index < 5; index += 1) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09 - index * 0.006, 0.26, 3), materials.glow);
      spike.position.set(0, height * 0.3 + index * height * 0.14, 0.27);
      spike.rotation.x = -Math.PI / 2;
      group.add(spike);
    }

    const eyes = this.createEyes(materials.eye, 0.052);
    eyes.position.set(0, height + 0.32, -0.31);
    group.add(eyes);

    const toothLeft = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 8), materials.tooth);
    toothLeft.position.set(-0.08, height + 0.16, -0.48);
    toothLeft.rotation.x = Math.PI;
    const toothRight = toothLeft.clone();
    toothRight.position.x = 0.08;
    group.add(toothLeft, toothRight);

    if (piece.type === "k" || piece.type === "q") {
      const atomicGlow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), materials.glow);
      atomicGlow.position.set(0, height + 0.5, -0.16);
      group.add(atomicGlow);
    }
  }

  addCapybaraBody(group, height, materials, piece) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14), materials.body);
    body.scale.set(1.18, 0.72 + height * 0.16, 0.82);
    body.position.y = height * 0.42 + 0.22;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 12), materials.body);
    head.scale.set(1.0, 0.82, 1.15);
    head.position.set(0, height + 0.2, -0.18);
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), materials.side);
    muzzle.scale.set(1.18, 0.72, 0.9);
    muzzle.position.set(0, height + 0.12, -0.4);
    group.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), materials.eye);
    nose.position.set(0, height + 0.15, -0.51);
    group.add(nose);

    const ears = this.pair(new THREE.SphereGeometry(0.075, 10, 8), materials.body, 0.16, height + 0.38, -0.12);
    ears.left.scale.set(0.85, 1.05, 0.5);
    ears.right.scale.copy(ears.left.scale);
    group.add(ears.left, ears.right);

    const eyes = this.createEyes(materials.eye, 0.045);
    eyes.position.set(0, height + 0.25, -0.39);
    group.add(eyes);

    const feet = this.pair(new THREE.SphereGeometry(0.08, 10, 8), materials.side, 0.2, 0.17, -0.22);
    feet.left.scale.set(1.25, 0.45, 1);
    feet.right.scale.copy(feet.left.scale);
    group.add(feet.left, feet.right);

    if (piece.type === "k" || piece.type === "q") {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), materials.accent);
      leaf.scale.set(1.5, 0.22, 0.75);
      leaf.position.set(0, height + 0.52, -0.02);
      leaf.rotation.z = 0.4;
      group.add(leaf);
    }
  }

  createMarker(type, material) {
    if (type === "k") {
      const group = new THREE.Group();
      const vertical = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), material);
      const horizontal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.1), material);
      horizontal.position.y = 0.1;
      group.add(vertical, horizontal);
      return group;
    }

    if (type === "q") {
      return this.createCrownMarker(material);
    }

    if (type === "r") {
      return new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.42), material);
    }

    if (type === "b") {
      return this.createMitreMarker(material);
    }

    if (type === "n") {
      return this.createHorseHeadMarker(material);
    }

    return new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), material);
  }

  createCrownMarker(material) {
    const group = new THREE.Group();
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), material);
    band.rotation.x = Math.PI / 2;
    group.add(band);

    for (let index = 0; index < 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 8), material);
      point.position.set(Math.cos(angle) * 0.17, 0.14, Math.sin(angle) * 0.17);
      group.add(point);
    }

    const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), material);
    jewel.position.y = 0.28;
    group.add(jewel);
    return group;
  }

  createMitreMarker(material) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 18), material);
    body.position.y = 0.12;
    body.scale.set(0.78, 1, 1);
    group.add(body);

    const base = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 18), material);
    base.rotation.x = Math.PI / 2;
    base.position.y = -0.08;
    group.add(base);

    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.07), material);
    notch.position.set(0.08, 0.18, -0.13);
    notch.rotation.z = -0.55;
    group.add(notch);

    return group;
  }

  createHorseHeadMarker(material) {
    const group = new THREE.Group();

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 6, 10), material);
    neck.position.set(-0.04, 0.02, 0);
    neck.rotation.z = -0.28;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.16), material);
    head.position.set(0.05, 0.2, -0.03);
    head.rotation.z = -0.2;
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.13), material);
    muzzle.position.set(0.16, 0.15, -0.04);
    muzzle.rotation.z = -0.12;
    group.add(muzzle);

    const earLeft = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), material);
    earLeft.position.set(0, 0.34, -0.04);
    earLeft.rotation.z = -0.2;
    const earRight = earLeft.clone();
    earRight.position.z = 0.05;
    group.add(earLeft, earRight);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.07), material);
    mane.position.set(-0.12, 0.2, 0);
    mane.rotation.z = -0.2;
    group.add(mane);

    return group;
  }

  limb(radius, length, material) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 12), material);
    mesh.rotation.x = 0.08;
    return mesh;
  }

  pair(geometry, material, x, y, z) {
    const left = new THREE.Mesh(geometry, material);
    const right = new THREE.Mesh(geometry, material);
    left.position.set(-x, y, z);
    right.position.set(x, y, z);
    return { left, right };
  }

  createEyes(material, size = 0.035) {
    const group = new THREE.Group();
    const left = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 8), material);
    const right = left.clone();
    left.position.x = -size * 2.2;
    right.position.x = size * 2.2;
    group.add(left, right);
    return group;
  }

  applyColor(model, piece, theme) {
    model.traverse((child) => {
      if (child.isMesh) {
        child.material = child.material.clone();
        child.material.color.set(piece.color === "w" ? theme.lightColor : theme.darkColor);
      }
    });
  }
}
