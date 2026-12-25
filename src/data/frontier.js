// Stable ids are used in saves. Each prop is [model, dx, dz, yaw, scale].
export const WORLD_RADIUS = 1180;
export const TILE_SIZE = 96;
export const FRONTIER = [
  { id: 'cedar', name: 'Кедровый дозор', x: 254, z: 62, gold: 80,
    props: [['izba', -6, -6, 0.4, 1.15], ['banner_blue', 5, 1], ['barrel', -3, 0], ['torch_lit', 3, 0]] },
  { id: 'gate', name: 'Врата Севера', x: -72, z: -310, gold: 120,
    props: [['ruin_arch', 0, -4, 0, 2], ['shrine_pillar', -6, 0, 0, 2], ['shrine_pillar', 6, 0, 0, 2], ['torch_lit', 4, 2]] },
  { id: 'forge', name: 'Забытая кузня', x: -352, z: 96, gold: 150,
    props: [['izba', 6, -5, -0.5], ['smith_table', 3, 0], ['banner_red', -4, 0], ['torch_lit', -2, -3]] },
  { id: 'circle', name: 'Круг рассвета', x: 160, z: 432, gold: 180,
    props: Array.from({length: 8}, (_, i) => ['shrine_pillar', 8*Math.sin(i*Math.PI/4), 8*Math.cos(i*Math.PI/4), i*Math.PI/4, 1.8]) }
];
