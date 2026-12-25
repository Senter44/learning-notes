(() => {
  'use strict';

  const S = window.Scene3D;

  const {
    group, at, box, lathe, cylinder, torus, sphere,
    shadow, mix, PI, TAU, series
  } = S;

  const cream = '#fff2d4';
  const brass = '#edb04e';
  const steel = '#a3bac5';
  const dark = '#29253a';

  // A cylinder aligned between arbitrary endpoints.

  function rod(parent, a, b, r, color, n = 12) {
    const [x, y, z] = b.map((v, i) => v - a[i]);
    const h = Math.hypot(x, y, z);

    const part = at(
      cylinder(parent, r, h, color, n),
      a[0] + x / 2,
      a[1] + y / 2,
      a[2] + z / 2
    );

    part.rotation = [
      Math.atan2(Math.hypot(x, z), y),
      Math.atan2(x, z),
      0
    ];

    return part;
  }

  function hoop(parent, x, y, z, radius, tube, color) {
    const ring = at(torus(parent, radius, tube, color, 24, 7), x, y, z);
    ring.rotation[0] = PI / 2;
    return ring;
  }

  // A key with a hollow bow and individually cut teeth.

  function key(parent, teeth = [.18, .1, .23], color = '--secret') {
    const k = group(parent);

    hoop(k, -.46, 0, 0, .23, .075, color);
    at(box(k, .98, .14, .14, color, .05), .22, 0, 0);

    teeth.forEach((h, i) => {
      at(box(k, .11, h + .04, .13, color, .025),
        .64 - i * .17, -h / 2, 0);
    });

    return k;
  }

  // One shackle leg remains captive when the lock opens.

  function padlock(parent, color = '--secret') {
    const lock = group(parent);
    const shackle = group(lock);

    const arch = series(17, i => [
      .36 * Math.cos(PI * i / 16),
      .61 + .36 * Math.sin(PI * i / 16),
      0
    ]);

    for (let i = 1; i < arch.length; i++) {
      rod(shackle, arch[i - 1], arch[i], .096, steel);
      at(sphere(shackle, .096, steel, 8), ...arch[i]);
    }

    for (const x of [-.36, .36]) {
      const foot = x < 0 ? -.2 : .26;

      rod(shackle, [x, foot, 0], [x, .63, 0], .096, steel);
      at(cylinder(lock, .135, .056, brass, 16), x, .399, 0);
    }

    const body = box(lock, 1.17, .8, .51, color, .17);
    body.layer = 1;

    const face = group(lock, { layer: 2 });

    const esc = at(cylinder(face, .239, .049, brass), 0, .015, .271);
    esc.rotation[0] = PI / 2;

    const hole = at(cylinder(face, .086, .04, dark, 16), 0, .065, .308);
    hole.rotation[0] = PI / 2;

    at(box(face, .093, .16, .04, dark, .012), 0, -.038, .309);

    lock.open = u => {
      shackle.position = [-.09 * u, .49 * u, -.21 * u];
      shackle.rotation = [0, .77 * u, .12 * u];
    };

    return lock;
  }

  function envelope(parent) {
    const mail = group(parent);

    box(mail, 2.42, 1.43, .13, cream, .062);

    const piping = group(mail, { layer: 1 });

    for (const s of [-1, 1]) {
      rod(piping,
        [s * 1.14, .63, .082],
        [0, -.12, .082],
        .021, '#c68850');

      rod(piping,
        [s * 1.14, -.63, .082],
        [s * .37, .08, .082],
        .017, '#d69c62');
    }

    const wax = at(cylinder(mail, .17, .067, '--proof'), 0, -.12, .112);
    wax.rotation[0] = PI / 2;
    wax.layer = 2;

    return mail;
  }

  // Separate walls leave a real opening for the contents.
  // The lid rotates around its rear hinge.

  function chest(parent) {
    const base = group(parent);
    const wood = '#d59053';
    const trim = '#975734';

    shadow(base, 0, .08, 3.35, 2.22, .36);

    const back = group(base, { layer: -5 });

    at(box(back, 4.6, .26, 2.92, trim, .14), 0, .16, 0);
    at(box(back, 4.54, 1.43, .2, wood, .09), 0, .91, -1.34);

    for (const s of [-1, 1]) {
      at(box(back, .21, 1.45, 2.79, wood, .09),
        s * 2.17, .91, 0);

      rod(back,
        [s * 1.44, 1.62, -1.41],
        [s * 1.93, 1.62, -1.41],
        .11, brass);
    }

    const front = group(base, { layer: 1 });

    at(box(front, 4.57, 1.46, .22, wood, .1), 0, .9, 1.35);

    for (const x of [-1.7, 1.7]) {
      at(box(front, .32, 1.5, .1, trim, .04), x, .91, 1.49).layer = 1;

      for (const y of [.35, 1.46]) {
        at(sphere(front, .068, brass, 10), x, y, 1.56).layer = 2;
      }
    }

    const lid = at(group(base, { layer: 4 }), 0, 1.63, -1.43);

    at(box(lid, 4.74, .36, 3.04, '#edb374', .16), 0, .18, 1.43);

    for (const x of [-1.7, 1.7]) {
      at(box(lid, .32, .058, 2.99, trim, .025),
        x, .372, 1.43).layer = 1;
    }

    at(box(lid, .43, .44, .12, brass, .05),
      -.69, .057, 2.97).layer = 2;

    base.lid = lid;

    base.open = u => {
      lid.rotation = [-1.27 * u, 0, 0];
    };

    return base;
  }

  // The readable address stays outside the parcel.
  // A house and a tower distinguish the two destinations.

  function address(parent) {
    const tag = group(parent);

    box(tag, 2.15, .08, 1.22, cream, .13);

    at(torus(tag, .082, .025, brass, 14, 5),
      -.85, .054, 0).layer = 1;

    const house = group(tag, { layer: 1 });
    const tower = group(tag, { layer: 1 });

    at(box(house, .61, .04, .49, '--public', .04),
      .35, .074, .12);

    for (const s of [-1, 1]) {
      const beam = at(
        box(house, .57, .057, .108, '#9c4829', .03),
        .35 + s * .21, .095, -.24
      );

      beam.rotation[1] = -s * .64;
    }

    at(box(house, .15, .03, .25, cream),
      .35, .107, .245).layer = 1;

    at(box(tower, .62, .042, .93, '--attack', .05),
      .35, .074, 0);

    for (const x of [.21, .49]) {
      for (const z of [-.27, 0, .27]) {
        at(box(tower, .135, .022, .13, cream),
          x, .106, z).layer = 1;
      }
    }

    tag.change = changed => {
      house.visible = !changed;
      tower.visible = changed;
    };

    return tag;
  }

  // The open checker exposes its teeth and the corresponding wax sockets.

  function seal(parent, checker = false) {
    const stamp = group(parent);

    if (checker) {
      torus(stamp, .548, .082, '--proof');

      const handle = at(key(stamp), 0, .43, -.35);
      handle.scale = [.79, .79, .79];

      rod(stamp, [0, 0, -.55], [0, .43, -.35], .065, brass);
    } else {
      cylinder(stamp, .59, .12, '--proof', 32);

      at(torus(stamp, .523, .046, '--proof', 28, 6),
        0, .06, 0).layer = 1;

      const star = at(
        box(stamp, .26, .038, .26, cream, .055),
        0, .083, 0
      );

      star.rotation[1] = PI / 4;
      star.layer = 1;
    }

    for (const a of [.1, 2, 3.77]) {
      const x = .37 * Math.cos(a);
      const z = .37 * Math.sin(a);

      if (checker) {
        rod(stamp, [x, 0, z], [x * 1.48, 0, z * 1.48], .052, brass);
      }

      const tooth = cylinder(
        stamp,
        .082,
        checker ? .215 : .024,
        checker ? brass : dark,
        12
      );

      at(tooth, x, checker ? -.079 : .068, z).layer = 2;
    }

    return stamp;
  }

  function verdict(parent, good) {
    const mark = group(parent);

    const bars = good
      ? [
          [[-.36, .01], [-.1, -.25]],
          [[-.1, -.25], [.4, .31]]
        ]
      : [
          [[-.3, -.3], [.3, .3]],
          [[-.3, .3], [.3, -.3]]
        ];

    const color = good ? '--ok' : '--attack';

    for (const [a, b] of bars) {
      rod(mark, [...a, 0], [...b, 0], .079, color);

      for (const pt of [a, b]) {
        at(sphere(mark, .079, color, 8), ...pt, 0);
      }
    }

    return mark;
  }

  // Hollow ceramic cup. The inner wall, paint, outer wall and rim have
  // distinct drawing layers so the paint stays inside the vessel.

  function cup(parent) {
    const cup = group(parent);

    shadow(cup, 0, .08, 1.36, 1.17, .34);

    const ivory = mix('#f6d9af', '--surface', .23);

    lathe(cup, [
      [.72, .04], [.76, .13], [.89, 1.18], [.88, 1.22]
    ], ivory, 32, false).layer = 3;

    lathe(cup, [
      [.82, 1.21], [.68, .12]
    ], '#bd906f', 32, false).layer = -1;

    at(cylinder(cup, .68, .05, '#a67c60'),
      0, .12, 0).layer = -2;

    at(torus(cup, .855, .066, cream, 32, 8),
      0, 1.2, 0).layer = 5;

    lathe(cup, [
      [.727, .038], [.77, .086], [.764, .138]
    ], '#a56944', 32, false).layer = 4;

    const band = lathe(cup, [
      [.792, .31], [.818, .49]
    ], cream, 32, false);

    band.layer = 4;

    const pool = group(cup, { layer: 1 });
    const paint = cylinder(pool, 1, .045, cream, 36);

    const glint = at(
      sphere(pool, .116, '#fff9de', 10),
      -.38, .028, .23
    );

    glint.scale = [1.75, .12, .55];
    glint.layer = 1;
    glint.opacity = .8;

    cup.fill = (amount, color) => {
      const y = .17 + .895 * amount;
      const r = .68 + .13 * amount;

      pool.visible = amount > 0;
      pool.scale = [r, 1, r];
      pool.position = [0, y, 0];

      paint.color = color;
      band.color = mix(ivory, color, Math.min(1, amount * 3));
    };

    return cup;
  }

  function jug(parent, color) {
    const jug = group(parent);

    lathe(jug, [
      [.38, -.57],
      [.52, -.49],
      [.57, -.3],
      [.49, .37],
      [.54, .5]
    ], color, 24, false);

    at(cylinder(jug, .5, .035, color), 0, .47, 0);

    at(torus(jug, .52, .05, cream), 0, .5, 0);

    hoop(jug, -.55, .01, 0, .31, .085, color);

    rod(jug, [.38, .08, 0], [.85, .52, 0], .132, color);
    rod(jug, [.79, .46, 0], [.88, .55, 0], .15, cream);

    at(torus(jug, .531, .027, cream), 0, -.35, 0);

    return jug;
  }

  function dropper(parent, color) {
    const pen = group(parent);

    lathe(pen, [
      [.046, 0], [.061, .17], [.15, .34], [.15, 1.02]
    ], '#b8d5dc', 18);

    lathe(pen, [
      [.06, .1], [.158, .34], [.158, .79]
    ], color, 18, false).bias = .08;

    at(cylinder(pen, .213, .17, brass), 0, 1.012, 0);

    const bulb = at(sphere(pen, .24, color), 0, 1.35, 0);

    bulb.scale = [1, 1.55, 1];

    pen.squeeze = u => {
      bulb.scale = [1 - .22 * u, 1.55 - .18 * u, 1 - .22 * u];
    };

    return pen;
  }

  // Each tile represents one byte.
  // Eight engraved pips display the actual bits, most significant first.
  // The continuous colour spectrum is also derived from the byte.

  function tile(parent, size = 1) {
    const tile = group(parent);

    tile.scale = [size, size, size];

    const slab = box(tile, .96, .235, .96, '--math', .12);

    const dots = series(8, i => {
      const d = at(
        cylinder(tile, .067, .023, cream, 8),
        (i % 4 - 1.5) * .19,
        .118,
        i < 4 ? -.126 : .126
      );

      d.layer = 1;
      return d;
    });

    const spectrum = [
      '--secret', '--proof', '--math',
      '--attack', '--public', '#3397bd'
    ];

    tile.setByte = byte => {
      const v = byte / 256 * spectrum.length;
      const k = Math.floor(v);

      slab.color = mix(
        spectrum[k],
        spectrum[(k + 1) % spectrum.length],
        v - k
      );

      dots.forEach((d, i) => {
        d.color = byte & (128 >> i) ? '#fff8da' : '#30273e';
      });
    };

    return tile;
  }

  function tray(parent) {
    const tray = group(parent);

    shadow(tray, 0, .1, 3.8, 3.69, .35);

    at(box(tray, 4.73, .32, 4.73, '#bd7543', .24),
      0, .18, 0).layer = -5;

    at(box(tray, 4.38, .09, 4.38, '#59404a', .15),
      0, .343, 0).layer = -4;

    for (const s of [-1, 1]) {
      at(box(tray, 4.56, .13, .142, brass, .066),
        0, .393, s * 2.244).layer = -3;

      at(box(tray, .142, .13, 4.43, brass, .066),
        s * 2.244, .393, 0).layer = -3;
    }

    return tray;
  }

  Object.assign(S.props, {
    rod,
    key,
    padlock,
    envelope,
    chest,
    address,
    seal,
    verdict,
    cup,
    jug,
    dropper,
    tile,
    tray,
    cream,
    brass,
    steel
  });
})();
