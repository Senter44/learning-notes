(() => {
  'use strict';

  // World coordinates use +Y up and +Z towards the viewer.
  // Angles are radians. Step indices start at zero.
  // Load site.js, scene3d.js, scene3d-props.js, then the chapter scripts.

  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos } = Math;

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;

  function ease(t, a = 0, b = 1) {
    const u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  }

  const pulse = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d);
  const mix = (a, b, t) => ({ a, b, t: clamp(t) });
  const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

  const sub = (a, b) => a.map((x, i) => x - b[i]);

  const dot = (a, b) =>
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const cross = ([x, y, z], [u, v, w]) =>
    [y * w - z * v, z * u - x * w, x * v - y * u];

  // Geometry is built once. Poses only change node properties.

  function group(parent, opts = {}) {
    const node = Object.assign({
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: true,
      color: '--soft',
      opacity: 1,
      layer: 0,
      bias: 0,
      children: [],
      vertices: [],
      faces: []
    }, opts);

    if (parent) parent.children.push(node);
    return node;
  }

  function at(node, x, y, z) {
    node.position = [x, y, z];
    return node;
  }

  function mesh(parent, vertices, faces, color) {
    return group(parent, { vertices, faces, color });
  }

  function quad(parent, corners, color) {
    return mesh(parent, corners, [[0, 1, 2, 3]], color);
  }

  // Horizontal rings run clockwise seen from above.
  // A profile runs from its bottom to its top.

  function loft(parent, rings, color, caps = true) {
    const n = rings[0].length;
    const faces = [];
    const end = (rings.length - 1) * n;

    for (let i = 0; i < end; i++) {
      const j = (i + 1) % n ? i + 1 : i + 1 - n;
      faces.push([i, i + n, j + n, j]);
    }

    if (caps) {
      faces.push(series(n, i => i));
      faces.push(series(n, i => end + n - 1 - i));
    }

    return mesh(parent, rings.flat(), faces, color);
  }

  function lathe(parent, profile, color, n = 24, caps = true) {
    const rings = profile.map(([r, y]) => series(n, i => {
      const a = TAU * i / n;
      return [r * cos(a), y, r * sin(a)];
    }));

    return loft(parent, rings, color, caps);
  }

  function cylinder(parent, r, h, color, n = 24) {
    return lathe(parent, [[r, -h / 2], [r, h / 2]], color, n);
  }

  function sphere(parent, r, color, n = 14) {
    const m = Math.ceil(n / 2);

    return lathe(parent, series(m + 1, i => {
      const a = PI * (i / m - .5);
      return [r * Math.max(.001, cos(a)), r * sin(a)];
    }), color, n);
  }

  function torus(parent, r, tube, color, n = 28, sides = 8) {
    return lathe(parent, series(sides + 1, i => {
      const a = TAU * i / sides;
      return [r + tube * cos(a), tube * sin(a)];
    }), color, n, false);
  }

  function box(parent, w, h, d, color, radius = 0) {
    const r = Math.min(radius, w * .49, d * .49);
    const b = Math.min(r * .48, h * .32);

    function ring(y, inset) {
      if (!r) {
        return [
          [w / 2, y, d / 2],
          [-w / 2, y, d / 2],
          [-w / 2, y, -d / 2],
          [w / 2, y, -d / 2]
        ];
      }

      return series(16, i => {
        const k = Math.floor(i / 4);
        const a = (k + i % 4 / 3) * PI / 2;

        return [
          (k === 0 || k === 3 ? 1 : -1) * (w / 2 - r)
            + (r - inset) * cos(a),
          y,
          (k < 2 ? 1 : -1) * (d / 2 - r)
            + (r - inset) * sin(a)
        ];
      });
    }

    const v = h / 2;

    const rings = b
      ? [ring(-v, b), ring(-v + b, 0), ring(v - b, 0), ring(v, b)]
      : [ring(-v, 0), ring(v, 0)];

    return loft(parent, rings, color);
  }

  function shadow(parent, x, z, rx, rz, strength = .25, y = 0) {
    return group(parent, {
      position: [x, y, z],
      shadow: [rx, rz, strength]
    });
  }

  // Affine matrices are stored by column.
  // Local transforms apply scale, then X, Y and Z rotation.

  const identity = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, 0]
  ];

  const apply = (m, [x, y, z], w = 1) => [
    m[0][0] * x + m[1][0] * y + m[2][0] * z + m[3][0] * w,
    m[0][1] * x + m[1][1] * y + m[2][1] * z + m[3][1] * w,
    m[0][2] * x + m[1][2] * y + m[2][2] * z + m[3][2] * w
  ];

  function world(m, node) {
    const [x, y, z] = node.rotation;
    const a = cos(x), b = sin(x);
    const c = cos(y), d = sin(y);
    const e = cos(z), f = sin(z);

    const axes = [
      [e * c, f * c, -d],
      [e * d * b - f * a, f * d * b + e * a, c * b],
      [e * d * a + f * b, f * d * a - e * b, c * a]
    ];

    const out = axes.map((axis, i) =>
      apply(m, axis.map(v => v * node.scale[i]), 0)
    );

    out.push(apply(m, node.position));
    return out;
  }

  // Colour recipes retain CSS variable names until each render.
  // A new per-frame cache picks up the current Cipher Atlas theme.

  function palette() {
    const cache = new Map();

    function rgb(key) {
      if (cache.has(key)) return cache.get(key);

      let value;

      if (typeof key === 'object') {
        const a = rgb(key.a);
        const b = rgb(key.b);
        value = a.map((v, i) => lerp(v, b[i], key.t));
      } else {
        let hex = key.startsWith('--') ? window.CA.css(key) : key;

        if (/^#[0-9a-f]{3}$/i.test(hex)) {
          hex = '#' + hex.slice(1).split('').map(c => c + c).join('');
        }

        const n = parseInt(hex.slice(1), 16);
        value = [n >> 16 & 255, n >> 8 & 255, n & 255];
      }

      cache.set(key, value);
      return value;
    }

    return (key, light = 1) => {
      const values = rgb(key).map(x => Math.round(
        light <= 1 ? x * light : x + (255 - x) * (light - 1)
      ));

      return 'rgb(' + values.join(',') + ')';
    };
  }

  // Bounds are an array of boxes.
  // Each box is [xmin, ymin, zmin, xmax, ymax, zmax].
  // Fit every projected corner, including the nearest ones.

  function camera(bounds, yaw, pitch, w, h) {
    const cy = cos(yaw), sy = sin(yaw);
    const cp = cos(pitch), sp = sin(pitch);

    function rotate([x, y, z]) {
      const q = sy * x + cy * z;
      return [cy * x - sy * z, cp * y - sp * q, sp * y + cp * q];
    }

    const pts = bounds.flatMap(b => series(8, i =>
      rotate([
        b[i & 1 ? 3 : 0],
        b[i & 2 ? 4 : 1],
        b[i & 4 ? 5 : 2]
      ])
    ));

    const mid = k => {
      const values = pts.map(p => p[k]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    };

    const cx = mid(0);
    const cy0 = mid(1);
    const f = 1.65 * Math.max(w, h);

    const dist = Math.max(...pts.map(([x, y, z]) =>
      z + f * Math.max(
        Math.abs(x - cx) / (.466 * w),
        Math.abs(y - cy0) / (.456 * h)
      )
    ));

    const eye = [cx, cy0, dist];

    function project(v) {
      const [x, y, z] = rotate(v);
      const s = f / (dist - z);

      return [
        w / 2 + (x - cx) * s,
        h / 2 - (y - cy0) * s,
        z
      ];
    }

    return { project, eye, rotate };
  }

  function draw(g, root, bounds, yaw, pitch) {
    const { width: w, height: h } = g.canvas;
    const { project, eye, rotate } = camera(bounds, yaw, pitch, w, h);
    const paint = palette();
    const list = [];
    const shadows = [];

    g.clearRect(0, 0, w, h);

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, paint('--surface'));
    bg.addColorStop(1, paint(mix('--surface', '--soft', .78)));

    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    function visit(node, m, alpha, layer, bias) {
      if (!node.visible || node.opacity <= 0) return;

      const mat = world(m, node);

      alpha *= node.opacity;
      layer += node.layer;
      bias += node.bias;

      if (node.shadow) {
        const [rx, rz, k] = node.shadow;
        const point = (x, z) => project(apply(mat, [x, 0, z]));

        shadows.push([
          point(0, 0),
          point(rx, 0),
          point(0, rz),
          alpha * k
        ]);
      }

      if (node.faces.length) {
        const vertices = node.vertices.map(v => apply(mat, v));
        const screen = vertices.map(project);

        for (const face of node.faces) {
          const a = vertices[face[0]];
          const b = vertices[face[1]];
          const c = vertices[face[2]];

          const normal = cross(sub(b, a), sub(c, a));
          const len = Math.hypot(...normal);

          if (len < 1e-10) continue;

          const facing = dot(rotate(normal), sub(eye, rotate(a)));

          if (facing <= 0 && !node.twoSided) continue;

          const light = .82 + .32
            * dot(normal, [-.42, .82, .38])
            * (facing < 0 ? -1 : 1) / len;

          const points = face.map(i => screen[i]);

          const depth = points.reduce((v, p) => v + p[2], 0)
            / points.length + bias;

          list.push({
            points,
            depth,
            layer,
            alpha,
            fill: paint(node.color, light)
          });
        }
      }

      for (const child of node.children) {
        visit(child, mat, alpha, layer, bias);
      }
    }

    visit(root, identity, 1, 0, 0);

    // Project a soft ellipse onto the floor for each contact shadow.

    for (const [[x, y], a, b, k] of shadows) {
      g.save();

      g.transform(
        a[0] - x, a[1] - y,
        b[0] - x, b[1] - y,
        x, y
      );

      const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);

      fade.addColorStop(0, 'rgba(20,16,32,' + k + ')');
      fade.addColorStop(.55, 'rgba(20,16,32,' + k * .62 + ')');
      fade.addColorStop(1, 'rgba(20,16,32,0)');

      g.fillStyle = fade;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }

    // Layers separate surfaces with known containment relationships.
    // Depth sorting handles individual faces within each layer.

    list.sort((a, b) => a.layer - b.layer || a.depth - b.depth);

    g.lineJoin = 'round';
    g.lineWidth = .65;

    for (const { points, alpha, fill } of list) {
      g.globalAlpha = alpha;
      g.fillStyle = g.strokeStyle = fill;

      g.beginPath();
      g.moveTo(points[0][0], points[0][1]);

      for (let i = 1; i < points.length; i++) {
        g.lineTo(points[i][0], points[i][1]);
      }

      g.closePath();
      g.fill();

      if (alpha > .97) g.stroke();
    }

    g.globalAlpha = 1;
  }

  const definitions = new Map();
  const props = {};

  const primitives = {
    group, at, mesh, quad, loft, lathe, cylinder, sphere, torus,
    box, shadow, clamp, lerp, ease, pulse, mix, series, PI, TAU
  };

  function mount(el, def) {
    if (el.scene3d) return;

    const root = group(null);
    const scene = def.build({ ...primitives, root, props });
    const steps = def.steps.length;
    const cam = def.camera;

    let yaw = cam.yaw, pitch = cam.pitch;
    let step = 0, p = 0;
    let playing = true;
    let visible = !window.IntersectionObserver;
    let last = null, raf = 0;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    function add(parent, tag, name, text = '') {
      const n = document.createElement(tag);
      n.className = 's3-' + name;
      n.textContent = text;
      parent.appendChild(n);
      return n;
    }

    const canvas = add(el, 'canvas', 'canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.style.touchAction = 'pan-y';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';

    const g = canvas.getContext('2d');

    const caption = add(el, 'p', 'caption');
    caption.setAttribute('aria-live', 'polite');
    caption.setAttribute('aria-atomic', 'true');

    const controls = add(el, 'div', 'controls');

    function button(parent, name, text, fn, label = text) {
      const btn = add(parent, 'button', name, text);
      btn.type = 'button';
      btn.setAttribute('aria-label', label);
      btn.addEventListener('click', fn);
      return btn;
    }

    const back = button(controls, 'back', 'Back', () => go(step - 1, 1));
    const row = add(controls, 'div', 'dots');

    const dots = def.steps.map(({ caption }, i) =>
      button(row, 'dot', '●', () => go(i, 1),
        'Step ' + (i + 1) + ' of ' + steps + '. ' + caption)
    );

    const next = button(controls, 'next', 'Next', () => play(step + 1));

    button(controls, 'replay', 'Replay', () => play(step), 'Replay this step');
    button(controls, 'reset', 'Reset view', () => view(cam.yaw, cam.pitch));

    function describe() {
      const info = def.steps[step];

      caption.textContent = info.caption;

      canvas.setAttribute('aria-label',
        'Step ' + (step + 1) + ' of ' + steps + '. ' + info.alt
        + ' Use arrow keys to rotate.');

      back.disabled = step === 0;
      next.disabled = step === steps - 1;

      dots.forEach((dot, i) => {
        if (i === step) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
      });
    }

    function render() {
      if (canvas.width && canvas.height) {
        draw(g, root, def.bounds, yaw, pitch);
      }
    }

    function sample() {
      scene.pose(step, p);
      render();
    }

    function resize() {
      const w = canvas.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const a = Math.round(w * dpr);
      const b = Math.round(w * dpr * (w < 520 ? 5 / 4 : 10 / 16));

      if (!w || (a === canvas.width && b === canvas.height)) return;

      canvas.width = a;
      canvas.height = b;
      render();
    }

    function cancel() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = null;
    }

    function schedule() {
      if (playing && visible && !document.hidden && !raf) {
        raf = requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      raf = 0;

      if (!playing || !visible || document.hidden) return;

      if (last !== null) {
        p = clamp(p + (now - last) / def.steps[step].ms);
      }

      last = now;

      if (p === 1) playing = false;

      sample();
      schedule();
    }

    // Explicit seeks honour the supplied fraction for deterministic tests.

    function go(index, fraction = 1) {
      if (!Number.isFinite(index) || !Number.isFinite(fraction)) return;

      cancel();
      playing = false;
      step = clamp(Math.trunc(index), 0, steps - 1);
      p = clamp(fraction);

      describe();
      sample();
    }

    function play(index) {
      go(index, reduced.matches ? 1 : 0);
      playing = p < 1;
      schedule();
    }

    function view(y = cam.yaw, x = cam.pitch) {
      if (!Number.isFinite(y) || !Number.isFinite(x)) return;

      yaw = clamp(y, ...cam.yawRange);
      pitch = clamp(x, ...cam.pitchRange);
      render();
    }

    let drag = null;

    canvas.addEventListener('pointerdown', e => {
      if (drag || e.button !== 0 || !e.isPrimary) return;

      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', e => {
      if (drag && drag.id === e.pointerId) {
        view(drag.yaw - (e.clientX - drag.x) * .009,
          drag.pitch + (e.clientY - drag.y) * .009);
      }
    });

    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(name, e => {
        if (drag?.id === e.pointerId) drag = null;
      });
    }

    canvas.addEventListener('keydown', e => {
      const v = {
        ArrowLeft: [-.1, 0], ArrowRight: [.1, 0],
        ArrowUp: [0, .1], ArrowDown: [0, -.1]
      }[e.key];

      if (!v || e.altKey || e.ctrlKey || e.metaKey) return;

      e.preventDefault();
      view(yaw + v[0], pitch + v[1]);
    });

    el.scene3d = { go, steps, view };

    if (reduced.matches) {
      p = 1;
      playing = false;
    }

    describe();
    scene.pose(step, p);
    resize();

    window.addEventListener('resize', resize);
    window.addEventListener('themechange', render);

    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

    reduced.addEventListener('change', () => {
      if (reduced.matches && playing) go(step, 1);
    });

    document.addEventListener('visibilitychange', () => {
      cancel();
      schedule();
    });

    if (window.IntersectionObserver) {
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        cancel();
        schedule();
      }).observe(canvas);
    }

    schedule();
  }

  function scan() {
    document.querySelectorAll('div.scene3d[data-scene]').forEach(el => {
      const def = definitions.get(el.dataset.scene.padStart(2, '0'));
      if (def && !el.scene3d) mount(el, def);
    });
  }

  function define(def) {
    definitions.set(String(def.id).padStart(2, '0'), def);
    if (document.readyState !== 'loading') scan();
  }

  window.Scene3D = { ...primitives, props, define, scan };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scan);
  } else {
    scan();
  }
})();
