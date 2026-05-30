import * as THREE from "three";
import { BOARD_OFFSET, SQUARE_SIZE, squareToPosition } from "./coordinates.js";

const lightSquare = 0xf0d9b5;
const darkSquare = 0xb58863;
const highlightSquare = 0xf5e663;
const legalSquare = 0x7ad17d;
const checkSquare = 0xf06a5f;

export class BoardMesh {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.squares = new Map();
    scene.add(this.group);
    this.createBoard();
  }

  createBoard() {
    const baseGeometry = new THREE.BoxGeometry(8 * SQUARE_SIZE + 0.35, 0.22, 8 * SQUARE_SIZE + 0.35);
    const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x2f2520, roughness: 0.85 });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = -0.18;
    base.receiveShadow = true;
    this.group.add(base);

    for (let file = 0; file < 8; file += 1) {
      for (let rank = 0; rank < 8; rank += 1) {
        const square = `${"abcdefgh"[file]}${rank + 1}`;
        const geometry = new THREE.BoxGeometry(SQUARE_SIZE, 0.12, SQUARE_SIZE);
        const color = (file + rank) % 2 === 0 ? darkSquare : lightSquare;
        const material = new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
        const mesh = new THREE.Mesh(geometry, material);
        const position = squareToPosition(square);
        mesh.position.set(position.x, -0.05, position.z);
        mesh.receiveShadow = true;
        mesh.userData.square = square;
        mesh.userData.baseColor = color;
        this.squares.set(square, mesh);
        this.group.add(mesh);
      }
    }

    const border = new THREE.Mesh(
      new THREE.BoxGeometry(8 * SQUARE_SIZE + 0.72, 0.16, 8 * SQUARE_SIZE + 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1f1714, roughness: 0.9 })
    );
    border.position.y = -0.26;
    this.group.add(border);
  }

  getClickableSquares() {
    return [...this.squares.values()];
  }

  clearHighlights() {
    for (const mesh of this.squares.values()) {
      mesh.material.color.setHex(mesh.userData.baseColor);
      mesh.position.y = -0.05;
    }
  }

  setSelection(square) {
    const mesh = this.squares.get(square);
    if (!mesh) {
      return;
    }

    mesh.material.color.setHex(highlightSquare);
    mesh.position.y = 0;
  }

  setLegalMoves(moves) {
    for (const move of moves) {
      const mesh = this.squares.get(move.to);
      if (!mesh) {
        continue;
      }

      mesh.material.color.setHex(legalSquare);
      mesh.position.y = -0.01;
    }
  }

  setCheck(square) {
    const mesh = this.squares.get(square);
    if (!mesh) {
      return;
    }

    mesh.material.color.setHex(checkSquare);
    mesh.position.y = 0;
  }
}
