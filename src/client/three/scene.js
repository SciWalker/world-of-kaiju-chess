import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { BoardMesh } from "./board-mesh.js";
import { PieceMeshes } from "./piece-meshes.js";
import { Animations } from "./animations.js";
import { SceneRaycaster } from "./raycaster.js";

export class KaijuChessScene {
  constructor(container, onSquareClick) {
    this.container = container;
    this.onSquareClick = onSquareClick;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x20201d);
    this.clock = new THREE.Clock();

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(4.8, 7.5, 8.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 15;
    this.controls.maxPolarAngle = Math.PI * 0.42;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.target.set(0, 0, 0);

    this.addLights();
    this.board = new BoardMesh(this.scene);
    this.pieces = new PieceMeshes(this.scene);
    this.animations = new Animations(this.pieces);
    this.raycaster = new SceneRaycaster(this.camera, this.renderer);

    this.renderer.domElement.addEventListener("pointerdown", (event) => this.handlePointerDown(event));
    window.addEventListener("resize", () => this.resize());
    this.resize();
    this.animate();
  }

  addLights() {
    const hemi = new THREE.HemisphereLight(0xf8f1df, 0x3d4b59, 1.8);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 9, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    this.scene.add(key);
  }

  resize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  resetCamera() {
    this.camera.position.set(4.8, 7.5, 8.2);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  async renderPosition(board, themesByColor) {
    await this.pieces.renderBoard(board, themesByColor);
  }

  updateHighlights(selectedSquare, legalMoves, checkSquare) {
    this.board.clearHighlights();
    if (selectedSquare) {
      this.board.setSelection(selectedSquare);
    }
    this.board.setLegalMoves(legalMoves);
    if (checkSquare) {
      this.board.setCheck(checkSquare);
    }
  }

  animateMove(move, onComplete) {
    this.pieces.removePiece(move.to);
    this.animations.movePiece(move.from, move.to, onComplete);
  }

  handlePointerDown(event) {
    const objects = [...this.pieces.getClickablePieces(), ...this.board.getClickableSquares()];
    const hit = this.raycaster.pick(event, objects);
    const square = hit?.object?.userData?.square;
    if (square) {
      this.onSquareClick(square);
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = this.clock.getDelta();
    this.controls.update();
    this.animations.update(delta);
    this.renderer.render(this.scene, this.camera);
  }
}
