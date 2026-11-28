import {
  Box3, CapsuleGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, TorusGeometry, TorusKnotGeometry,
  LatheGeometry, Vector2, Vector3, SphereGeometry, MathUtils, type Object3D,
} from 'three';
import type { DemoShape } from './project';

export function createDemoModel(shape: DemoShape) {
  const group = new Group();

  if (shape === 'helix') {
    const material = new MeshStandardMaterial({ color: '#887eb6', roughness: .27, metalness: .43 });
    const knot = new Mesh(new TorusKnotGeometry(.72, .235, 220, 28, 2, 3), material);
    knot.rotation.set(.33, -.2, -.31);
    group.add(knot);
  }

  if (shape === 'orbit') {
    const shell = new MeshStandardMaterial({ color: '#8199b4', metalness: .68, roughness: .27 });
    const trim = new MeshStandardMaterial({ color: '#c9d8ee', metalness: .7, roughness: .22 });
    const core = new Mesh(new SphereGeometry(.5, 40, 24), new MeshStandardMaterial({ color: '#5279ab', metalness: .46, roughness: .24 }));
    core.scale.set(.82, 1, .82);
    group.add(core);

    const band = new TorusGeometry(.71, .115, 18, 90);
    const rim = new TorusGeometry(.81, .021, 12, 90);
    for (const [index, angle] of [-.85, .22, 1.3].entries()) {
      const ring = new Group();
      ring.rotation.set(angle, index * .57, -.28);
      ring.add(new Mesh(band, shell), new Mesh(rim, trim));
      group.add(ring);
    }
  }

  if (shape === 'fold') {
    const profile = Array.from({ length: 70 }, (_, index) => {
      const t = index / 69;
      const radius = .51 + .12 * Math.cos((t - .16) * Math.PI * 2) + .045 * Math.cos(t * Math.PI * 30);
      return new Vector2(radius * Math.min(1, t * 30, (1 - t) * 27), t * 1.7 - .85);
    });
    const geometry = new LatheGeometry(profile, 112);
    const vertices = geometry.attributes.position;
    for (let index = 0; index < vertices.count; index++) {
      const x = vertices.getX(index);
      const z = vertices.getZ(index);
      const y = vertices.getY(index);
      const angle = Math.atan2(z, x);
      const ripple = 1 + .10 * Math.cos(8 * angle + y * 4.4);
      vertices.setXYZ(index, x * ripple + Math.sin(y * 2.3) * .10, y, z * ripple);
    }
    geometry.computeVertexNormals();
    const form = new Mesh(geometry, new MeshStandardMaterial({ color: '#cf9a81', roughness: .39, metalness: .26 }));
    form.rotation.z = MathUtils.degToRad(-15);
    group.add(form);

    const base = new Mesh(new CapsuleGeometry(.3, .2, 6, 24), new MeshStandardMaterial({ color: '#ad7660', roughness: .55, metalness: .3 }));
    base.scale.y = .18;
    base.position.y = -.76;
    group.add(base);
  }

  return group;
}

export function normalizeModel(object: Object3D) {
  const outer = new Group();
  let vertices = 0;
  let triangles = 0;
  object.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const vertexCount = child.geometry.attributes.position?.count ?? 0;
    vertices += vertexCount;
    triangles += (child.geometry.index?.count ?? vertexCount) / 3 * (child instanceof InstancedMesh ? child.count : 1);
    child.castShadow = true;
    child.receiveShadow = true;
  });
  // glTF's cached mesh bounds avoid a synchronous walk over every vertex in dense scenes.
  const bounds = new Box3().setFromObject(object, vertices <= 100_000);
  const size = bounds.getSize(new Vector3());
  if (bounds.isEmpty() || !Number.isFinite(size.length()) || size.length() === 0) {
    throw new Error('The model has no visible geometry.');
  }
  const center = bounds.getCenter(new Vector3());
  const factor = 1.9 / Math.max(size.x, size.y, size.z);
  const normalized = new Group();
  normalized.add(object);
  normalized.position.set(-center.x * factor, -bounds.min.y * factor, -center.z * factor);
  normalized.scale.setScalar(factor);
  outer.add(normalized);

  const halfSize = size.multiplyScalar(factor / 2);
  return {
    object: outer,
    bounds: new Box3(halfSize.clone().negate(), halfSize),
    height: halfSize.y * 2,
    triangles,
  };
}
