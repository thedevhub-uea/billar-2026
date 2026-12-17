import { InteractionField, random } from '@ignite/sdk';
import { Three as T, palette, material, type Finish } from '@ignite/sdk/graphics';
import { el, tr, type Lab } from './lab';
export function run(lab: Lab) {
  const s = lab.stage,
    swatches = Object.keys(palette) as Finish[],
    field = new InteractionField(50);
  const values = swatches.map((key) => material(key));
  const spheres = values.map((m, i) => {
    const mesh = new T.Mesh(new T.SphereGeometry(0.7, 48, 32), m);
    mesh.position.set(
      (i % 4) * 1.7 - 2.55,
      1 + Math.floor(i / 4) * 0.68,
      1 - Math.floor(i / 4) * 1.75,
    );
    mesh.castShadow = true;
    s.scene.add(mesh);
    s.box([mesh.position.x, mesh.position.y - 0.89, mesh.position.z], [1.58, 0.35, 1.58], 0xdfe4eb);
    return mesh;
  });
  const fibres = new T.InstancedMesh(new T.ConeGeometry(0.026, 0.37, 4), material('grass'), 2500);
  s.scene.add(fibres);
  const matrix = new T.Matrix4(),
    rng = random();
  function bend(i: number, p: number) {
    const k = 1 - p * 0.9;
    matrix
      .makeScale(1, k, 1)
      .setPosition(((i % 50) - 25) * 0.065, 0.185 * k, Math.floor(i / 50) * 0.05 + 2);
    fibres.setMatrixAt(i, matrix);
  }
  for (let i = 0; i < 2500; i++) {
    bend(i, 0);
    fibres.setColorAt(i, new T.Color().setHSL(0.37, 0.68, 0.28 + 0.24 * rng()));
  }
  const roller = new T.Mesh(new T.SphereGeometry(0.42), material('metal'));
  s.scene.add(roller);
  const input = el<HTMLInputElement>('level');
  input.hidden = false;
  let selected = 0;
  function choose() {
    input.value = String(values[selected]!.roughness * 100);
  }
  choose();
  s.defer(() => {
    input.oninput = null;
  });
  input.oninput = () => {
    values[selected]!.roughness = Number(input.value) / 100;
  };
  s.on('gameplay', (dt) => {
    if (lab.keys.take('action')) {
      selected = (selected + 1) % 16;
      choose();
    }
    const x = Math.sin(lab.time) * 18;
    roller.position.set(x * 0.065, 0.56, 3.25);
    field.touch(25 + x, 25, 7);
    field.step(dt, bend);
    fibres.instanceMatrix.needsUpdate = true;
    spheres.forEach((sphere, i) => sphere.scale.setScalar(i === selected ? 1.18 : 1));
    lab.status(swatches[selected] + ' · ' + tr('Rugosidad ', 'Roughness ') + input.value + '%');
  });
  s.camera.position.set(0, 5.1, 9);
  s.camera.lookAt(0, 1.6, 0);
  lab.hint(
    'E cambia la muestra. Ajusta la rugosidad.',
    'E selects the next finish. Adjust roughness.',
  );
}
