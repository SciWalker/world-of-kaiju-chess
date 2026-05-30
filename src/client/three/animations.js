import { squareToPosition } from "./coordinates.js";

export class Animations {
  constructor(pieceMeshes) {
    this.pieceMeshes = pieceMeshes;
    this.activeMove = null;
    this.clock = 0;
  }

  movePiece(from, to, onComplete) {
    const mesh = this.pieceMeshes.movePiece(from, to);
    if (!mesh) {
      onComplete?.();
      return;
    }

    this.activeMove = {
      mesh,
      from: { x: mesh.position.x, z: mesh.position.z },
      to: squareToPosition(to),
      elapsed: 0,
      duration: 0.28,
      onComplete
    };
  }

  update(delta) {
    this.clock += delta;

    for (const mesh of this.pieceMeshes.meshes.values()) {
      if (this.activeMove?.mesh === mesh) {
        continue;
      }
      const seed = mesh.userData.idleSeed || 0;
      mesh.position.y = 0.12 + Math.sin(this.clock * 2.2 + seed) * 0.018;
    }

    if (!this.activeMove) {
      return;
    }

    const move = this.activeMove;
    move.elapsed += delta;
    const progress = Math.min(move.elapsed / move.duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    move.mesh.position.x = move.from.x + (move.to.x - move.from.x) * eased;
    move.mesh.position.z = move.from.z + (move.to.z - move.from.z) * eased;
    move.mesh.position.y = 0.12 + Math.sin(progress * Math.PI) * 0.42;

    if (progress >= 1) {
      move.mesh.position.set(move.to.x, 0.12, move.to.z);
      this.activeMove = null;
      move.onComplete?.();
    }
  }
}
