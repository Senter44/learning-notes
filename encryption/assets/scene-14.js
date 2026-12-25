(() => {
  'use strict';

  window.Scene3D.define({
    id: '14',

    camera: {
      yaw: -.055,
      pitch: 1.13,
      yawRange: [-.42, .42],
      pitchRange: [.86, 1.44]
    },

    bounds: [
      [-3.24, 0, -2.49, 3.24, .36, 2.49],
      [-2.91, .35, -2.31, 2.91, .67, -1.13],
      [-2.74, .35, -.99, 2.28, .87, 1.18],
      [-.61, .35, 1.29, 1.29, .83, 2.32]
    ],

    steps: [
      {
        ms: 2150,
        caption: 'Without noise, the marks point straight to the secret.',
        alt: 'Five dots land in a straight line. A masked pointer follows them to a hidden key.'
      },
      {
        ms: 2100,
        caption: 'A little noise nudges each mark a different way.',
        alt: 'Springs shake the dots sideways by different amounts. The straight trail disappears.'
      },
      {
        ms: 2450,
        caption: 'Now the thief sees several possible hiding places.',
        alt: 'The masked pointer swings between five covered spots. The picture illustrates uncertainty without proving security.'
      },
      {
        ms: 3000,
        caption: 'Too much noise can confuse even the owner.',
        alt: 'The owner’s key brings a guide that fits the small shifts. Larger shifts push dots outside its rings.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, sphere, torus, mesh,
      shadow, ease, pulse, mix, series, PI, TAU
    }) {
      const { brass, cream, rod } = props;

      const plum = '#392e47';
      const red = mix('--attack', '#c82e42', .58);
      const teal = mix('--secret', '#138f83', .55);
      const ink = mix('--math', '#6e39a7', .66);
      const flat = -PI / 2;

      // A wooden printing board with a brass edge and ruled paper.

      const board = group(root, { layer: -10 });

      shadow(root, 0, .08, 4.23, 3.24, .34);

      at(box(board, 6.46, .28, 4.96, '#ad613d', .26),
        0, .15, 0);

      at(box(board, 6.34, .1, 4.84, brass, .23),
        0, .29, 0).layer = 1;

      at(box(board, 6.14, .06, 4.64, cream, .19),
        0, .34, 0).layer = 2;

      const grid = group(board, { layer: 3 });

      for (let i = -5; i <= 5; i++) {
        at(box(grid, .014, .011, 4.31, '#e3cba9'),
          i * .54, .375, 0);

        at(box(grid, 5.81, .011, .014, '#e3cba9'),
          0, .375, i * .43);
      }

      // Five covered destinations form a shallow arc.
      // Their positions and the pointer movement are a visual analogy.
      // All displacements are independent of any cryptosystem.

      const pivot = 1.78;

      const covers = series(5, i => {
        const x = (i - 2) * 1.16;
        const z = -1.76 + .045 * x * x;

        const socket = at(group(root), x, .42, z);

        cylinder(socket, .515, .09, '#a56437');

        at(cylinder(socket, .477, .052, brass),
          0, .06, 0).layer = 1;

        const cap = at(
          cylinder(socket, .407, .078, plum),
          0, .11, 0
        );

        cap.layer = 2;

        const hole = group(socket, { layer: 3 });

        at(cylinder(hole, .11, .03, cream),
          0, .16, -.06);

        at(box(hole, .105, .033, .19, cream, .022),
          0, .16, .071);

        const angle = -Math.atan2(x, pivot - z);

        const ray = at(
          group(root, { layer: -3 }),
          0, .414, pivot
        );

        ray.rotation[1] = angle;

        const length = Math.hypot(x, pivot - z) - .54;

        at(box(ray, .046, .018, length, red),
          0, 0, -length / 2);

        return { cap, hole, angle, ray };
      });

      const secret = at(
        props.key(root, [.21, .09, .26], cream),
        0, .606, -1.76
      );

      secret.layer = 5;
      secret.rotation[0] = flat;

      // A single bright pointer moves above the paper.
      // Fainter rays appear when it begins searching.

      const needle = at(
        group(root, { layer: -2 }),
        0, .449, pivot
      );

      at(box(needle, .074, .043, 2.52, red, .03),
        0, 0, -1.26);

      const tip = mesh(needle, [
        [-.21, 0, -2.46],
        [.21, 0, -2.46],
        [0, 0, -3]
      ], [[0, 1, 2]], red);

      tip.twoSided = true;

      // A little eye mask identifies the thief without a label.

      const dial = at(
        group(root, { layer: 6 }),
        0, .5, pivot
      );

      cylinder(dial, .464, .15, brass);

      const face = at(
        cylinder(dial, .407, .08, red),
        0, .09, 0
      );

      face.layer = 1;

      const mask = at(
        group(dial, { layer: 2 }),
        0, .155, 0
      );

      box(mask, .98, .09, .34, plum, .16);

      for (const s of [-1, 1]) {
        const eye = at(
          sphere(mask, .118, cream, 12),
          s * .205, .055, 0
        );

        eye.scale = [1.25, .3, .74];
        eye.rotation[1] = s * .28;
        eye.layer = 1;

        at(cylinder(mask, .048, .035, plum, 12),
          s * .18, .092, 0).layer = 2;
      }

      // The owner's key replaces the mask during the final step.

      const owner = at(
        props.key(dial, undefined, cream),
        0, .21, 0
      );

      owner.rotation[0] = flat;
      owner.layer = 3;

      const cross = at(
        props.verdict(root, false),
        .87, .56, pivot
      );

      cross.rotation[0] = flat;
      cross.layer = 7;

      // Separate springs give each mark its own displacement.
      // The owner's rings illustrate a limited tolerance for noise.

      const offsets = [-.12, .11, -.096, .121, -.11];
      const wide = [-1.32, .81, -.62, 1.48, -.97];

      const rows = series(5, i => {
        const z = (2 - i) * .43;

        const dot = at(
          group(root, { layer: 3 }),
          0, 0, z
        );

        cylinder(dot, .118, .085, ink, 18);

        at(cylinder(dot, .061, .014, '#dec5ff', 12),
          0, .048, 0).layer = 1;

        const gauge = at(
          torus(root, .216, .028, teal, 22, 6),
          0, .464, z
        );

        gauge.layer = 1;

        const spring = at(group(root), -2.55, .491, z);

        at(box(spring, .23, .21, .353, brass, .062),
          -.02, 0, 0);

        const coil = group(spring);

        const points = series(33, j => [
          j / 32,
          .094 * Math.sin(j * PI / 4),
          .112 * Math.cos(j * PI / 4)
        ]);

        for (let j = 1; j < points.length; j++) {
          rod(coil, points[j - 1], points[j],
            .026, '#695676', 7);
        }

        const shoe = box(
          spring, .092, .16, .293, brass, .04
        );

        shoe.layer = 1;

        return { dot, gauge, spring, coil, shoe, z };
      });

      const stops = [0, 4, 1, 3, 0];

      return {
        pose(step, p) {
          const t = step + p;

          const reveal = pulse(t, .69, .92, 1, 1.18);
          const hunt = ease(t, 2, 2.13);
          const read = ease(t, 3, 3.24);
          const fail = ease(t, 3.65, 3.91);

          // Step 1. The marks settle into a straight trail.
          // The pointer follows it and reveals the central key.

          secret.visible = reveal > 0;
          secret.scale = [
            .51 * reveal,
            .51 * reveal,
            .51 * reveal
          ];

          let angle = covers[4].angle * (1 - ease(t, .12, .72));

          // Step 3. The pointer searches several covered destinations.
          // Absolute timing makes each swing independently reproducible.

          stops.forEach((k, j) => {
            const start = 2 + .19 * j;
            const previous = j ? covers[stops[j - 1]].angle : 0;

            angle += (covers[k].angle - previous)
              * ease(t, start, start + .18);
          });

          const span =
            (3.54 - .48 * Math.tan(angle) ** 2) / Math.cos(angle);

          needle.rotation[1] = angle;
          needle.scale = [1, 1, (span - .54) / 3];

          needle.opacity =
            (1 - read) * (1 - .81 * (ease(t, 1, 1.22) - hunt));

          mask.rotation[1] = angle * .42;
          mask.opacity = 1 - read;

          face.color = mix(red, teal, read);

          owner.scale = [.5 * read, .5 * read, .5 * read];

          cross.scale = [fail, fail, fail];

          covers.forEach(({ cap, hole, ray, angle: a }, i) => {
            const found = i === 2 ? reveal : 0;

            const hover =
              hunt * (1 - read)
              * (1 - ease(Math.abs(angle - a), .02, .18));

            cap.color = mix(mix(plum, teal, found), red, hover);
            hole.opacity = 1 - found;
            ray.opacity = .29 * hunt * (1 - read);
          });

          rows.forEach(({ dot, gauge, spring, coil, shoe, z }, i) => {
            const land = ease(t, i * .115, i * .115 + .22);
            const u = t - .038 * i;

            // Step 2 introduces small independent shifts.
            // Step 4 pushes the marks beyond the owner's guide.

            const small = ease(u, 1.17, 1.64);
            const big = ease(u, 3.44, 3.76);

            const shake =
              pulse(u, 1.16, 1.28, 1.55, 1.71)
              + pulse(u, 3.42, 3.5, 3.67, 3.79);

            const x =
              offsets[i] * (small - big)
              + wide[i] * big
              + .105 * shake * Math.sin(5 * TAU * u + i);

            const size = land * (1 - .38 * (read - big));

            dot.visible = land > 0;

            dot.scale = [size, size, size];

            dot.position = [
              x,
              .493 + .32 * (1 - land),
              z
            ];

            gauge.opacity = read;
            gauge.color = mix(teal, red, ease(Math.abs(x), .21, .36));

            const reach =
              pulse(u, 1, 1.17, 1.68, 1.84)
              + pulse(u, 3.26, 3.43, 3.77, 3.84);

            const length = (2.39 + x) * reach;

            spring.opacity = Math.min(1, 4 * reach);
            coil.scale = [length, 1, 1];
            shoe.position = [length, 0, 0];
          });
        }
      };
    }
  });
})();
