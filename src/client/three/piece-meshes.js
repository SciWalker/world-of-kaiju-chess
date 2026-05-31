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
    // Build what the board should look like
    const desired = new Map();
    for (let rankIndex = 0; rankIndex < board.length; rankIndex += 1) {
      for (let fileIndex = 0; fileIndex < board[rankIndex].length; fileIndex += 1) {
        const piece = board[rankIndex][fileIndex];
        if (!piece) {
          continue;
        }
        const square = `${"abcdefgh"[fileIndex]}${8 - rankIndex}`;
        desired.set(square, piece);
      }
    }

    // Remove meshes that no longer belong on the board or have changed piece type/color
    for (const [square, mesh] of this.meshes) {
      const piece = desired.get(square);
      const existing = mesh.userData.piece;
      if (!piece || piece.type !== existing.type || piece.color !== existing.color) {
        this.group.remove(mesh);
        this.meshes.delete(square);
      }
    }

    // Add only pieces that are missing from the current mesh map
    const jobs = [];
    for (const [square, piece] of desired) {
      if (!this.meshes.has(square)) {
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

    if (piece.type === "r") {
      this.addCartBase(group, materials);
    } else if (piece.type === "n") {
      this.addSmallGroundShadow(group, materials);
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.16, 20), materials.side);
      base.position.y = 0.08;
      group.add(base);
    }

    if (theme.id === "godzilla") {
      this.addGodzillaBody(group, height, materials, piece);
    } else if (theme.id === "capybara") {
      this.addCapybaraBody(group, height, materials, piece);
    } else {
      this.addKingKongBody(group, height, materials, piece);
    }

    this.addRoleDetails(group, height, materials, piece);

    if (piece.type === "p") {
      group.scale.setScalar(0.88);
    }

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
      claw: new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.5 }),
      page: new THREE.MeshStandardMaterial({ color: 0xf7ead2, roughness: 0.72 }),
      cover: new THREE.MeshStandardMaterial({ color: 0x4b1f24, roughness: 0.64 }),
      armor: new THREE.MeshStandardMaterial({ color: 0xb8bec8, roughness: 0.32, metalness: 0.42 }),
      cloth: new THREE.MeshStandardMaterial({
        color: piece.color === "w" ? 0xd9d0f2 : 0x452151,
        roughness: 0.74,
        metalness: 0.02
      }),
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
    chest.scale.set(1.26, 1, 0.82);
    chest.position.y = height * 0.46 + 0.18;
    group.add(chest);

    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.58, 8, 14), materials.body);
    shoulders.position.set(0, height * 0.78 + 0.15, -0.01);
    shoulders.rotation.z = Math.PI / 2;
    group.add(shoulders);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), materials.side);
    belly.scale.set(1.0, 0.78, 0.35);
    belly.position.set(0, height * 0.48 + 0.08, -0.25);
    group.add(belly);

    const chestPatch = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 10), materials.side);
    chestPatch.scale.set(1.45, 0.9, 0.22);
    chestPatch.position.set(0, height * 0.7 + 0.08, -0.3);
    group.add(chestPatch);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), materials.body);
    head.scale.set(1.18, 0.9, 0.98);
    head.position.set(0, height + 0.34, -0.03);
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), materials.side);
    muzzle.scale.set(1.25, 0.72, 0.82);
    muzzle.position.set(0, height + 0.27, -0.22);
    group.add(muzzle);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.08), materials.side);
    brow.position.set(0, height + 0.42, -0.2);
    group.add(brow);

    const nostrils = this.pair(new THREE.SphereGeometry(0.018, 8, 6), materials.eye, 0.042, height + 0.28, -0.34);
    group.add(nostrils.left, nostrils.right);

    const leftLeg = this.limb(0.13, 0.36, materials.body);
    leftLeg.position.set(-0.17, 0.31, 0.02);
    leftLeg.rotation.z = 0.1;
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.17;
    rightLeg.rotation.z = -0.1;
    group.add(leftLeg, rightLeg);

    const leftArm = this.limb(0.13, height * 0.74, materials.body);
    leftArm.position.set(-0.43, height * 0.5, -0.02);
    leftArm.rotation.z = -0.32;
    group.add(leftArm);

    const rightArm = this.limb(0.13, height * 0.74, materials.body);
    rightArm.position.set(0.43, height * 0.5, -0.02);
    rightArm.rotation.z = 0.32;
    group.add(rightArm);

    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), materials.side);
    leftHand.position.set(-0.46, height * 0.18, -0.06);
    leftHand.scale.set(1.08, 0.78, 0.96);
    const rightHand = leftHand.clone();
    rightHand.position.x = 0.46;
    group.add(leftHand, rightHand);
    this.addFingerRow(group, -0.46, height * 0.12, -0.18, -1, materials.claw);
    this.addFingerRow(group, 0.46, height * 0.12, -0.18, 1, materials.claw);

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

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), materials.body);
    chest.scale.set(0.92, 1.0, 0.72);
    chest.position.set(0, height * 0.76 + 0.08, -0.12);
    group.add(chest);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.38), materials.body);
    head.position.set(0, height + 0.3, -0.08);
    group.add(head);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), materials.accent);
    brow.position.set(0, height + 0.39, -0.31);
    group.add(brow);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.28), materials.body);
    snout.position.set(0, height + 0.24, -0.37);
    group.add(snout);

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.2), materials.side);
    lowerJaw.position.set(0, height + 0.14, -0.39);
    group.add(lowerJaw);

    this.addSegmentedTail(group, height, materials.body);

    const leftLeg = this.limb(0.11, 0.38, materials.body);
    leftLeg.position.set(-0.18, 0.34, -0.03);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.18;
    group.add(leftLeg, rightLeg);
    this.addClawCluster(group, -0.18, 0.13, -0.22, materials.tooth);
    this.addClawCluster(group, 0.18, 0.13, -0.22, materials.tooth);

    const leftArm = this.limb(0.06, 0.4, materials.body);
    leftArm.position.set(-0.28, height * 0.62, -0.13);
    leftArm.rotation.z = -0.6;
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.28;
    rightArm.rotation.z = 0.6;
    group.add(leftArm, rightArm);

    for (let index = 0; index < 7; index += 1) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11 - index * 0.007, 0.28 - index * 0.01, 3), materials.glow);
      spike.position.set(0, height * 0.18 + index * height * 0.12, 0.28);
      spike.rotation.x = -Math.PI / 2;
      spike.rotation.z = Math.PI / 3;
      group.add(spike);
    }

    const eyes = this.createEyes(materials.eye, 0.052);
    eyes.position.set(0, height + 0.33, -0.34);
    group.add(eyes);

    for (let index = 0; index < 4; index += 1) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 8), materials.tooth);
      tooth.position.set(-0.09 + index * 0.06, height + 0.16, -0.5);
      tooth.rotation.x = Math.PI;
      group.add(tooth);
    }

    const nostrils = this.pair(new THREE.SphereGeometry(0.015, 8, 6), materials.eye, 0.05, height + 0.26, -0.52);
    group.add(nostrils.left, nostrils.right);

    if (piece.type === "k" || piece.type === "q") {
      const atomicGlow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), materials.glow);
      atomicGlow.position.set(0, height + 0.5, -0.16);
      group.add(atomicGlow);
    }
  }

  addCapybaraBody(group, height, materials, piece) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14), materials.body);
    body.scale.set(1.3, 0.66 + height * 0.12, 0.9);
    body.position.set(0, height * 0.36 + 0.18, 0.03);
    group.add(body);

    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 10), materials.body);
    rump.scale.set(1.1, 0.78, 0.95);
    rump.position.set(0, height * 0.37 + 0.18, 0.28);
    group.add(rump);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 12), materials.body);
    head.scale.set(1.05, 0.86, 1.2);
    head.position.set(0, height + 0.12, -0.22);
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), materials.side);
    muzzle.scale.set(1.3, 0.72, 1.0);
    muzzle.position.set(0, height + 0.04, -0.44);
    group.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), materials.eye);
    nose.position.set(0, height + 0.08, -0.56);
    group.add(nose);

    const ears = this.pair(new THREE.SphereGeometry(0.075, 10, 8), materials.body, 0.15, height + 0.3, -0.12);
    ears.left.scale.set(0.7, 1.08, 0.45);
    ears.right.scale.copy(ears.left.scale);
    group.add(ears.left, ears.right);

    const eyes = this.createEyes(materials.eye, 0.045);
    eyes.position.set(0, height + 0.16, -0.43);
    group.add(eyes);

    const frontFeet = this.pair(new THREE.SphereGeometry(0.08, 10, 8), materials.side, 0.2, 0.15, -0.24);
    frontFeet.left.scale.set(1.25, 0.42, 1.05);
    frontFeet.right.scale.copy(frontFeet.left.scale);
    const backFeet = this.pair(new THREE.SphereGeometry(0.075, 10, 8), materials.side, 0.19, 0.14, 0.26);
    backFeet.left.scale.set(1.15, 0.4, 1);
    backFeet.right.scale.copy(backFeet.left.scale);
    group.add(frontFeet.left, frontFeet.right, backFeet.left, backFeet.right);

    this.addWhiskers(group, height, materials.claw);

    const toothLeft = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.015), materials.tooth);
    toothLeft.position.set(-0.025, height - 0.025, -0.565);
    const toothRight = toothLeft.clone();
    toothRight.position.x = 0.025;
    group.add(toothLeft, toothRight);

    if (piece.type === "k" || piece.type === "q") {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), materials.accent);
      leaf.scale.set(1.5, 0.22, 0.75);
      leaf.position.set(0, height + 0.52, -0.02);
      leaf.rotation.z = 0.4;
      group.add(leaf);
    }
  }

  addCartBase(group, materials) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.7), materials.side);
    deck.position.y = 0.16;
    group.add(deck);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.78), materials.accent);
    rim.position.y = 0.2;
    group.add(rim);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.3), materials.body);
    seat.position.set(0, 0.31, 0.06);
    group.add(seat);

    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.06), materials.accent);
    frontRail.position.set(0, 0.34, -0.34);
    const backRail = frontRail.clone();
    backRail.position.z = 0.34;
    group.add(frontRail, backRail);

    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.58), materials.accent);
    leftRail.position.set(-0.43, 0.34, 0);
    const rightRail = leftRail.clone();
    rightRail.position.x = 0.43;
    group.add(leftRail, rightRail);

    const axleMaterial = materials.claw || materials.side;
    const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 8), axleMaterial);
    frontAxle.position.set(0, 0.1, -0.26);
    frontAxle.rotation.z = Math.PI / 2;
    const backAxle = frontAxle.clone();
    backAxle.position.z = 0.26;
    group.add(frontAxle, backAxle);

    for (const x of [-0.46, 0.46]) {
      for (const z of [-0.26, 0.26]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 18), materials.claw);
        wheel.position.set(x, 0.1, z);
        wheel.rotation.z = Math.PI / 2;
        group.add(wheel);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12), materials.accent);
        hub.position.copy(wheel.position);
        hub.rotation.z = Math.PI / 2;
        group.add(hub);
      }
    }

    const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), materials.accent);
    pullBar.position.set(0, 0.18, -0.58);
    pullBar.rotation.x = Math.PI / 2;
    group.add(pullBar);
  }

  addSmallGroundShadow(group, materials) {
    const shadow = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.06, 18), materials.side);
    shadow.position.y = 0.03;
    shadow.scale.set(1.35, 1, 1.05);
    group.add(shadow);
  }

  addRoleDetails(group, height, materials, piece) {
    if (piece.type === "b") {
      this.addBible(group, height, materials);
    }

    if (piece.type === "n") {
      this.addKnightHorseAndArmor(group, height, materials);
    }

    if (piece.type === "k") {
      this.addKingCloth(group, height, materials);
    }

    if (piece.type === "q") {
      this.addQueenDress(group, height, materials);
    }
  }

  addBible(group, height, materials) {
    const book = new THREE.Group();
    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.2), materials.page);
    leftPage.position.x = -0.075;
    leftPage.rotation.z = -0.12;
    const rightPage = leftPage.clone();
    rightPage.position.x = 0.075;
    rightPage.rotation.z = 0.12;
    book.add(leftPage, rightPage);

    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.24), materials.cover);
    cover.position.y = -0.028;
    book.add(cover);

    const crossVertical = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.11), materials.tooth);
    crossVertical.position.set(0.095, 0.02, -0.005);
    const crossHorizontal = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.018), materials.tooth);
    crossHorizontal.position.set(0.095, 0.021, -0.005);
    book.add(crossVertical, crossHorizontal);

    for (let index = 0; index < 3; index += 1) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.075, 4, 6), materials.claw);
      finger.position.set(-0.16 + index * 0.035, 0.035, 0.105);
      finger.rotation.x = Math.PI / 2;
      book.add(finger);
    }

    book.position.set(-0.43, height * 0.34 + 0.06, -0.38);
    book.rotation.set(-0.28, -0.3, -0.12);
    group.add(book);
  }

  addKnightHorseAndArmor(group, height, materials) {
    for (const child of group.children) {
      child.position.y += 0.44;
      child.scale.multiplyScalar(0.82);
    }

    const horse = new THREE.Group();
    const horseBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.82, 8, 14), materials.side);
    horseBody.rotation.z = Math.PI / 2;
    horseBody.scale.set(1, 1.05, 0.78);
    horseBody.position.set(0, 0.34, -0.02);
    horse.add(horseBody);

    const horseNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 10), materials.side);
    horseNeck.position.set(0, 0.5, -0.42);
    horseNeck.rotation.x = -0.55;
    horse.add(horseNeck);

    const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.19, 0.18), materials.side);
    horseHead.position.set(0, 0.6, -0.62);
    horse.add(horseHead);

    const horseMuzzle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.15), materials.side);
    horseMuzzle.position.set(0, 0.54, -0.76);
    horse.add(horseMuzzle);

    const ears = this.pair(new THREE.ConeGeometry(0.032, 0.11, 4), materials.side, 0.06, 0.74, -0.61);
    horse.add(ears.left, ears.right);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.32, 0.1), materials.claw);
    mane.position.set(0, 0.56, -0.39);
    mane.rotation.x = -0.42;
    horse.add(mane);

    for (const x of [-0.26, 0.26]) {
      for (const z of [-0.3, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.38, 6, 8), materials.side);
        leg.position.set(x, 0.14, z);
        horse.add(leg);
      }
    }

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, 0.34), materials.cover);
    saddle.position.set(0, 0.59, -0.03);
    horse.add(saddle);

    const reins = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.68, 6), materials.claw);
    reins.position.set(0, 0.66, -0.43);
    reins.rotation.x = 1.05;
    horse.add(reins);

    group.add(horse);

    const riderLeftLeg = this.limb(0.045, 0.38, materials.body);
    riderLeftLeg.position.set(-0.29, height * 0.56 + 0.34, -0.02);
    riderLeftLeg.rotation.z = -0.32;
    riderLeftLeg.rotation.x = 0.52;
    const riderRightLeg = this.limb(0.045, 0.38, materials.body);
    riderRightLeg.position.set(0.29, height * 0.56 + 0.34, -0.02);
    riderRightLeg.rotation.z = 0.32;
    riderRightLeg.rotation.x = 0.52;
    group.add(riderLeftLeg, riderRightLeg);

    const breastplate = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), materials.armor);
    breastplate.scale.set(1.05, 0.7, 0.18);
    breastplate.position.set(0, height * 0.62 + 0.18, -0.36);
    group.add(breastplate);

    const shoulderArmor = this.pair(new THREE.SphereGeometry(0.08, 10, 8), materials.armor, 0.24, height * 0.76 + 0.14, -0.14);
    shoulderArmor.left.scale.set(1.2, 0.55, 0.85);
    shoulderArmor.right.scale.copy(shoulderArmor.left.scale);
    group.add(shoulderArmor.left, shoulderArmor.right);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), materials.armor);
    helmet.scale.set(1.0, 0.48, 0.84);
    helmet.position.set(0, height + 0.52, -0.03);
    group.add(helmet);
  }

  addKingCloth(group, height, materials) {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 18, 1, true), materials.cloth);
    robe.position.set(0, height * 0.42 + 0.05, -0.015);
    robe.scale.set(1, 1, 0.82);
    group.add(robe);

    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.035), materials.cloth);
    cape.position.set(0, height * 0.55 + 0.08, 0.31);
    cape.rotation.x = -0.12;
    group.add(cape);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 18), materials.accent);
    trim.position.set(0, height * 0.82 + 0.15, -0.02);
    trim.rotation.x = Math.PI / 2;
    group.add(trim);
  }

  addQueenDress(group, height, materials) {
    const gownMaterial = materials.cloth.clone();
    gownMaterial.side = THREE.DoubleSide;
    const gownHeight = height + 0.34;

    const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.48, gownHeight, 30, 1, true), gownMaterial);
    gown.position.set(0, gownHeight / 2 + 0.08, -0.005);
    gown.scale.set(1, 1, 0.86);
    group.add(gown);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.42, 24, 1, true), gownMaterial);
    bodice.position.set(0, height * 0.82 + 0.15, -0.02);
    bodice.scale.set(1.04, 1, 0.82);
    group.add(bodice);

    const frontPanel = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 12), gownMaterial);
    frontPanel.scale.set(1.28, 2.65, 0.18);
    frontPanel.position.set(0, height * 0.52 + 0.16, -0.4);
    group.add(frontPanel);

    const backTrain = new THREE.Mesh(new THREE.BoxGeometry(0.56, gownHeight * 0.92, 0.035), gownMaterial);
    backTrain.position.set(0, gownHeight * 0.5 + 0.1, 0.37);
    backTrain.rotation.x = -0.08;
    group.add(backTrain);

    const leftSidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.035, gownHeight * 0.8, 0.48), gownMaterial);
    leftSidePanel.position.set(-0.42, gownHeight * 0.48 + 0.11, 0.01);
    leftSidePanel.rotation.z = -0.08;
    const rightSidePanel = leftSidePanel.clone();
    rightSidePanel.position.x = 0.42;
    rightSidePanel.rotation.z = 0.08;
    group.add(leftSidePanel, rightSidePanel);

    const shoulderWrap = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 24), gownMaterial);
    shoulderWrap.position.set(0, height * 0.88 + 0.18, -0.02);
    shoulderWrap.rotation.x = Math.PI / 2;
    shoulderWrap.scale.set(1.15, 0.78, 1);
    group.add(shoulderWrap);

    const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, height * 0.5, 8, 12), gownMaterial);
    leftSleeve.position.set(-0.35, height * 0.53 + 0.1, -0.05);
    leftSleeve.rotation.z = -0.28;
    leftSleeve.scale.set(1.25, 1, 0.9);
    const rightSleeve = leftSleeve.clone();
    rightSleeve.position.x = 0.35;
    rightSleeve.rotation.z = 0.28;
    group.add(leftSleeve, rightSleeve);

    const collar = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 20, 1, true), materials.accent);
    collar.position.set(0, height * 0.95 + 0.23, -0.01);
    collar.scale.set(1, 0.7, 0.82);
    group.add(collar);

    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 8, 28), materials.accent);
    hem.position.set(0, 0.18, -0.005);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1, 0.86, 1);
    group.add(hem);

    const waistTrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.018, 8, 24), materials.accent);
    waistTrim.position.set(0, height * 0.68 + 0.12, -0.02);
    waistTrim.rotation.x = Math.PI / 2;
    waistTrim.scale.set(1.08, 0.82, 1);
    group.add(waistTrim);

    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.045), materials.accent);
    sash.position.set(0, height * 0.58 + 0.14, -0.43);
    sash.rotation.z = -0.16;
    group.add(sash);

    const lowerSash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.04), materials.accent);
    lowerSash.position.set(0.16, height * 0.38 + 0.12, -0.44);
    lowerSash.rotation.z = -0.08;
    group.add(lowerSash);
  }

  addFingerRow(group, x, y, z, direction, material) {
    for (let index = 0; index < 3; index += 1) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.08, 4, 6), material);
      finger.position.set(x + direction * (index - 1) * 0.035, y, z);
      finger.rotation.x = Math.PI / 2;
      group.add(finger);
    }
  }

  addSegmentedTail(group, height, material) {
    for (let index = 0; index < 4; index += 1) {
      const segment = new THREE.Mesh(new THREE.CapsuleGeometry(0.1 - index * 0.015, 0.28, 8, 10), material);
      segment.position.set(0, height * 0.28 - index * 0.035, 0.4 + index * 0.18);
      segment.rotation.x = 1.15 + index * 0.16;
      group.add(segment);
    }
  }

  addClawCluster(group, x, y, z, material) {
    for (let index = 0; index < 3; index += 1) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.08, 8), material);
      claw.position.set(x - 0.045 + index * 0.045, y, z);
      claw.rotation.x = -Math.PI / 2;
      group.add(claw);
    }
  }

  addWhiskers(group, height, material) {
    for (const side of [-1, 1]) {
      for (let index = 0; index < 3; index += 1) {
        const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 6), material);
        whisker.position.set(side * 0.11, height + 0.055 - index * 0.035, -0.56);
        whisker.rotation.z = Math.PI / 2 + side * (0.18 + index * 0.08);
        whisker.rotation.y = side * 0.2;
        group.add(whisker);
      }
    }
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
