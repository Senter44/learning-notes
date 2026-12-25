(() => {
  'use strict';

  window.Scene3D.define({
    id: '03',

    camera: {
      yaw: -.055,
      pitch: 1.19,
      yawRange: [-.39, .39],
      pitchRange: [.8, 1.43]
    },

    bounds: [
      [-3.8, 0, -2.82, 3.8, .56, 1.77],
      [-3.61, .45, -2.61, 3.61, 1.31, 1.6],
      [-3.43, 0, 1.72, -.44, 1.25, 3.08],
      [-2.99, .48, 1.75, -.79, 1.88, 3.04],
      [.06, 0, 1.58, 3.76, 1.01, 3.1]
    ],

    steps: [
      {
        ms: 2250,
        caption: 'Choose randomly for each light, with equal chances of yes and no.',
        alt: 'A heart lights up. Tumbling dice illustrate independent random choices for a secret stencil.'
      },
      {
        ms: 2650,
        caption: 'Each hole flips a light on or off.',
        alt: 'The stencil settles over the heart. Lights under holes switch. The others stay unchanged.'
      },
      {
        ms: 2650,
        caption: 'Flip the same lights again and the heart returns.',
        alt: 'The same holes reverse exactly the same switches, restoring the heart.'
      },
      {
        ms: 2750,
        caption: 'Every new message needs a fresh secret pattern of random bits.',
        alt: 'The used stencil feeds into a shredder. The dice tumble again for the next message.'
      }
    ],

    build({
      root, props, at, group, box, lathe, cylinder, torus,
      mesh, shadow, series, PI, TAU, ease, pulse, lerp, mix
    }) {
      const { brass, cream, rod } = props;

      const dark = '#2a283e';
      const wood = '#bd7543';
      const teal = mix('--secret', '#14968a', .56);
      const bright = '#ff5265';
      const dim = '#393952';

      const dx = 1.91;
      const dz = -.53;
      const pitch = .46;

      const pos = i => pitch * (i - 3);

      const heart = [
        '0000000',
        '0110110',
        '1111111',
        '1111111',
        '1111111',
        '0111110',
        '0011100',
        '0001000',
        '0000000'
      ];

      // Fixed illustration for deterministic replay.
      // The dice represent independent random choices.
      // They do not generate cryptographic key material.

      const pad = [
        '1101010',
        '1011001',
        '0010110',
        '1110100',
        '0100101',
        '1100011',
        '0111010',
        '1001101',
        '0110001'
      ];

      // Matching wooden beds align the light panel and stencil.

      for (const s of [-1, 1]) {
        const bed = at(
          group(root, { layer: -9 }),
          s * dx, 0, dz
        );

        shadow(bed, 0, .05, 2.57, 2.53, .33);

        at(box(bed, 3.68, .36, 4.58, wood, .19),
          0, .2, 0);

        at(box(bed, 3.5, .12, 4.42, brass, .13),
          0, .365, 0).layer = 1;

        at(box(bed, 3.35, .09, 4.27, dark, .09),
          0, .421, 0).layer = 2;

        for (const x of [-1.68, 1.68]) {
          for (const z of [-2.14, 2.14]) {
            at(cylinder(bed, .051, .046, cream, 10),
              x, .43, z).layer = 3;
          }
        }
      }

      // A square of stencil material surrounding a real circular hole.
      // The inner vertical wall gives the hole a visible thickness.

      function punch(parent) {
        const n = 16;
        const vertices = [];

        for (const [r, y] of [
          [.23, .053],
          [.177, .053],
          [.177, 0]
        ]) {
          for (let j = 0; j < n; j++) {
            const a = TAU * j / n;
            const u = Math.cos(a);
            const v = Math.sin(a);

            const k = r === .23
              ? r / Math.max(Math.abs(u), Math.abs(v))
              : r;

            vertices.push([k * u, y, k * v]);
          }
        }

        const faces = series(2 * n, j => {
          const next = j % n === n - 1
            ? j + 1 - n
            : j + 1;

          return [j, j + n, next + n, next];
        });

        mesh(parent, vertices, faces, teal);

        at(torus(parent, .18, .015, '#94ebca', 16, 4),
          0, .055, 0).layer = 1;
      }

      const stencil = group(root, { layer: 5 });

      // Every one of the 63 message bits has its own stencil bit.

      const rows = series(9, r => {
        const row = group(stencil);

        const cells = series(7, c => {
          const on = +heart[r][c];
          const bit = +pad[r][c];

          const lamp = at(
            group(root),
            -dx + pos(c),
            .469,
            dz + (r - 4) * pitch
          );

          const lens = lathe(lamp, [
            [.184, 0],
            [.189, .042],
            [.146, .081]
          ], dim, 12);

          const spot = at(
            cylinder(lamp, .045, .008, '#ffefbc', 8),
            -.064, .084, -.054
          );

          spot.layer = 1;

          const cell = at(group(row), pos(c), 0, 0);

          if (bit) {
            punch(cell);
          } else {
            at(box(cell, pitch, .055, pitch, teal),
              0, .0275, 0);
          }

          return { lamp, lens, spot, on, bit };
        });

        return { row, cells };
      });

      // Two small ivory dice on a felt-lined tray.

      const diceTray = at(
        group(root, { layer: -6 }),
        -dx, 0, 2.45
      );

      shadow(diceTray, 0, 0, 2.08, .86, .26);

      at(box(diceTray, 2.97, .23, 1.19, wood, .19),
        0, .134, 0);

      at(box(diceTray, 2.73, .06, .99, '#54767b', .13),
        0, .246, 0).layer = 1;

      function die() {
        const cube = group(root, { layer: 3 });

        box(cube, .77, .77, .77, cream, .115);

        const faces = [
          [0, 0, 0],
          [PI / 2, 0, 0],
          [0, 0, -PI / 2],
          [0, 0, PI / 2],
          [-PI / 2, 0, 0],
          [PI, 0, 0]
        ];

        const pips = [
          [4],
          [0, 8],
          [0, 4, 8],
          [0, 2, 6, 8],
          [0, 2, 4, 6, 8],
          [0, 2, 3, 5, 6, 8]
        ];

        faces.forEach((rotation, k) => {
          const face = group(cube, { rotation });

          for (const j of pips[k]) {
            const pip = at(
              cylinder(face, .059, .012, k ? dark : '#c43e42', 10),
              (j % 3 - 1) * .19,
              .386,
              (Math.floor(j / 3) - 1) * .19
            );

            pip.bias = .025;
          }
        });

        return cube;
      }

      const dice = [die(), die()];

      // A toothed roller accepts the stencil from the back.
      // Separate rows disappear as they pass beneath the roller.

      const cutter = at(group(root), dx, 0, 1.94);

      shadow(cutter, 0, .23, 2.28, 1.02, .29);

      at(box(cutter, 3.68, .32, 1.03, wood, .16),
        0, .19, .21).layer = -5;

      at(box(cutter, 3.36, .12, .82, dark, .08),
        0, .377, .24).layer = -4;

      const roller = group(cutter, {
        layer: 10,
        position: [0, .74, 0]
      });

      // Short drum segments keep the brass teeth correctly sorted.

      for (let i = 0; i < 14; i++) {
        const x = (i - 7) * .235;

        rod(
          roller,
          [x, 0, 0],
          [x + .197, 0, 0],
          .243, '--proof', 16
        );

        rod(
          roller,
          [x + .197, 0, 0],
          [x + .235, 0, 0],
          .255, brass, 16
        );
      }

      for (const s of [-1, 1]) {
        at(box(cutter, .29, .88, .65, wood, .12),
          s * 1.712, .48, 0).layer = 11;
      }

      const ribbons = series(14, i => {
        const strip = box(
          cutter,
          .163, .043, 1,
          i % 2 ? teal : '#62caaf',
          .021
        );

        strip.layer = 2;

        return strip;
      });

      return {
        pose(step, p) {
          const t = step + p;

          // Both passes use the same stencil and alignment.

          const across =
            pulse(t, 1.1, 1.34, 1.71, 1.94)
            + pulse(t, 2.1, 2.34, 2.71, 2.94);

          const lift =
            pulse(t, 1, 1.12, 1.34, 1.44)
            + pulse(t, 1.61, 1.71, 1.94, 2)
            + pulse(t, 2, 2.12, 2.34, 2.44)
            + pulse(t, 2.61, 2.71, 2.94, 3);

          const feed = ease(t, 3.04, 3.78);

          stencil.position = [
            lerp(dx, -dx, across),
            .483 + .082 * across + .73 * lift,
            dz
          ];

          roller.rotation = [feed * 4.82 / .243, 0, 0];

          rows.forEach(({ row, cells }, r) => {
            const z = (r - 4) * pitch + 4.82 * feed;

            row.position = [0, 0, z];
            row.visible = z + dz < 1.94;

            row.opacity = ease(
              t,
              .22 + r * .071,
              .39 + r * .071
            );

            cells.forEach(({ lamp, lens, spot, on, bit }, c) => {
              // A small wave makes the individual switches observable.
              // The stencil remains aligned throughout both waves.

              const delay = r * .013 + c * .003;

              const flip = bit * (
                ease(t, 1.445 + delay, 1.5 + delay)
                - ease(t, 2.445 + delay, 2.5 + delay)
              );

              // XOR changes the actual light state.
              // An unpunched cell leaves its original bit unchanged.

              const active = (on ^ +(flip >= .5))
                && t >= .04 + .031 * r;

              const tap = 4 * flip * (1 - flip);

              lamp.scale = [
                1 - .24 * tap,
                1 + 1.35 * tap,
                1 - .24 * tap
              ];

              lens.color = active ? bright : dim;
              spot.visible = !!active;
            });
          });

          // Step 1 introduces the pattern.
          // Step 4 starts fresh choices for a different message.

          dice.forEach((cube, i) => {
            const s = 2 * i - 1;

            const fresh = ease(t, 3.67, 3.98);
            const spin = ease(t, .015 + .04 * i, .93) + fresh;

            const hop = Math.abs(Math.sin(3 * PI * spin));

            cube.position = [
              -dx + s * (.62 + .143 * hop),
              .66 + .53 * hop,
              2.44
            ];

            cube.rotation = [
              i * PI / 2 + s * (TAU * spin + PI / 2 * fresh),
              s * (.23 + TAU * spin),
              s * TAU * spin
            ];
          });

          // Thin strips emerge on the other side of the cutter.
          // Discarding the stencil illustrates the one-use rule.

          ribbons.forEach((strip, i) => {
            const x = (i - 6.5) * .227;

            const size = pulse(
              t,
              3.17 + .005 * i,
              3.38 + .01 * (i % 4),
              3.8,
              3.97
            );

            const length = size * (
              .83 + .12 * Math.sin(22 * feed + i)
            );

            strip.visible = size > 0;
            strip.scale = [1, 1, length];

            strip.position = [
              x,
              .49,
              .13 + length / 2 + .3 * ease(t, 3.8, 3.97)
            ];

            strip.rotation = [
              .09 * Math.sin(23 * feed + i),
              x * .068,
              0
            ];
          });
        }
      };
    }
  });
})();
