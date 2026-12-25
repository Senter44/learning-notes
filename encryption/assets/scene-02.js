(() => {
  'use strict';

  window.Scene3D.define({
    id: '02',

    camera: {
      yaw: -.035,
      pitch: .94,
      yawRange: [-.63, .63],
      pitchRange: [.58, 1.34]
    },

    bounds: [
      [-3.21, 0, -1.34, 3.21, .69, 1.34],
      [-1.36, 0, -3.21, 1.36, .66, 3.21],
      [-2.64, 0, -2.64, 2.64, .72, 2.64],
      [-1.08, .48, -3.03, .55, 2.02, -2.29],
      [-2.99, .55, -1.84, 2.99, 2.02, 1.84],
      [-1.89, .55, -2.93, 1.89, 1.85, 2.93],
      [-2.51, .64, -2.38, 2.51, 2.68, 2.38]
    ],

    steps: [
      {
        ms: 2100,
        caption: 'Four steps from ten take us past zero to two.',
        alt: 'A frog jumps clockwise on twelve stones. The flag marks zero and a star marks one.'
      },
      {
        ms: 6500,
        caption: 'From zero, jumps of five land on every stone.',
        alt: 'The frog returns to the flag. Twelve jumps of five light all twelve stones.'
      },
      {
        ms: 3900,
        caption: 'Jumps of four visit just three stones.',
        alt: 'The ruler shortens. The frog lands on four, eight and zero, twice.'
      },
      {
        ms: 3100,
        caption: 'Starting at zero, jumps of four can never reach one.',
        alt: 'Nine unused stones sink. The frog repeats its triangle, always missing the gold star.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, sphere, torus,
      lathe, shadow, mesh, series, TAU, PI, ease, clamp, mix, lerp
    }) {
      const { cream, brass, rod } = props;
      const { sin, cos } = Math;

      const turn = TAU / 12;

      const point = (i, r = 2.46) => [
        r * sin(i * turn),
        -r * cos(i * turn)
      ];

      // A shallow wooden pond with a raised brass lip.

      const water = mix('#5bc5cb', '--surface', .22);

      shadow(root, 0, .04, 4, 3.85, .33);

      lathe(root, [
        [2.99, .025],
        [3.16, .12],
        [3.18, .27],
        [3.1, .34]
      ], '#b86f42', 56).layer = -9;

      at(cylinder(root, 3.09, .09, water, 56),
        0, .31, 0).layer = -8;

      at(torus(root, 3.12, .065, brass, 56, 6),
        0, .32, 0).layer = -7;

      // The twelve stones retain their positions throughout the example.

      const stones = series(12, i => {
        const [x, z] = point(i);

        const rock = at(
          group(root, { layer: -5 }),
          x, 0, z
        );

        const base = lathe(rock, [
          [.49, .34],
          [.568, .41],
          [.56, .58],
          [.493, .65]
        ], '#bc9172', 20);

        const top = at(
          cylinder(rock, .494, .035, cream, 20),
          0, .652, 0
        );

        top.layer = 1;

        const ring = at(
          torus(rock, .413, .037, brass, 20, 5),
          0, .68, 0
        );

        ring.layer = 2;

        // Stone one is the target for the inverse example.

        if (i === 1) {
          const star = series(10, k => {
            const [u, v] = point(
              k * 1.2,
              k % 2 ? .157 : .334
            );

            return [u, .696, v];
          });

          mesh(
            rock,
            [[0, .696, 0], ...star],
            series(10, k => [0, (k + 1) % 10 + 1, k + 1]),
            '#e68b17'
          ).layer = 3;
        }

        // Small inner beads count the distance around the ring.
        // Only the large stepping stones record actual landings.

        const [u, v] = point(i, 1.69);

        const bead = at(
          cylinder(root, .094, .045, cream, 12),
          u, .399, v
        );

        bead.layer = -3;

        return { rock, base, top, ring, bead };
      });

      // A little pennant marks the start of the cycle.

      const flag = at(
        group(root, { layer: -2 }),
        -.439, .77, -2.84
      );

      rod(flag, [0, -.29, 0], [0, 1.14, 0], .043, '#815132');

      at(sphere(flag, .082, brass, 10),
        0, 1.14, 0);

      const cloth = mesh(flag, [
        [0, 1.07, 0],
        [-.62, .89, .04],
        [0, .55, .19]
      ], [[0, 1, 2]], '#e64d42');

      cloth.twoSided = true;

      // A telescoping ruler counts individual steps within a jump.

      const ruler = group(root, { layer: -2 });

      const rail = at(
        box(ruler, 1, .115, .67, '#945638', .11),
        0, .462, 0
      );

      const marks = series(5, () => {
        const block = at(
          box(ruler, .419, .125, .52, brass, .075),
          0, .554, 0
        );

        block.layer = 1;

        at(cylinder(block, .083, .024, cream, 10),
          0, .067, 0).layer = 1;

        return block;
      });

      // Frog with folded hind legs, a cream belly and two raised eyes.

      const frog = group(root, { layer: 4 });

      const green = '#70bd42';
      const lime = '#91d550';
      const black = '#252337';

      function oval(x, y, z, rx, ry, rz, color, layer) {
        const part = at(sphere(frog, 1, color, 14), x, y, z);

        part.scale = [rx, ry, rz];
        part.layer = layer;

        return part;
      }

      oval(0, .31, -.05, .43, .35, .4, green, 0);
      oval(0, .31, .205, .31, .288, .2, '#f4ef9d', 1);
      oval(0, .64, .06, .535, .371, .395, lime, 2);

      for (const s of [-1, 1]) {
        oval(
          .413 * s, .193, -.12,
          .233, .202, .294,
          green, 0
        );

        oval(
          .375 * s, .075, .233,
          .206, .077, .219,
          lime, 1
        );

        oval(
          .283 * s, .902, .097,
          .23, .223, .221,
          green, 3
        );

        oval(
          .283 * s, .97, .206,
          .178, .178, .166,
          cream, 4
        );

        oval(
          .267 * s, 1.014, .322,
          .101, .111, .087,
          black, 5
        );

        oval(
          .267 * s - .035, 1.064, .385,
          .031, .033, .028,
          '#ffffff', 6
        );

        oval(
          .347 * s, .626, .365,
          .085, .041, .036,
          '#fa9175', 3
        );

        rod(frog,
          [0, .555, .455],
          [.151 * s, .607, .444],
          .021, black, 8).layer = 4;
      }

      const shade = cylinder(root, .49, .008, '#284047', 20);

      shade.layer = 0;

      // The dotted triangle records the three paths taken by jumps of four.

      const trail = series(3, k => {
        const [x, z] = point(4 * k);
        const [u, v] = point(4 * (k + 1));

        return series(9, j => {
          const f = .18 + .08 * j;

          const dot = at(
            cylinder(root, .048, .028, cream, 8),
            lerp(x, u, f), .393, lerp(z, v, f)
          );

          dot.layer = -6;

          return dot;
        });
      });

      return {
        pose(step, p) {
          const t = step + p;

          // The first jump starts at ten.
          // Each following experiment starts at zero.

          const reset = ease(t, 1, 1.16);
          const five = t > 1 && t <= 2;
          const stride = five ? 5 : 4;

          const count = t <= 1 ? 1
            : five ? 12
            : t <= 3 ? 6
            : 3;

          const start = t <= 1 ? .13
            : five ? 1.19
            : t <= 3 ? 2.16
            : 3.19;

          const end = t <= 1 ? .9
            : five ? 1.97
            : t <= 3 ? 2.94
            : 3.94;

          const travel = count * clamp((t - start) / (end - start));
          const n = Math.min(count - 1, Math.floor(travel));
          const u = ease(travel - n, .055, .9);
          const lift = 4 * u * (1 - u);

          const from = t <= 1 ? 10 : n * stride % 12;
          const to = (from + stride) % 12;

          const [ax, az] = point(from);
          const [bx, bz] = point(to);

          const returning = five && t < 1.16;

          // Follow the rim for the first wraparound.
          // Later jumps cross the pond directly between landing stones.

          const [x, z] = returning
            ? point(2 * (1 - reset))
            : t <= 1
              ? point(10 + 4 * u, 2.46 - .68 * lift)
              : [lerp(ax, bx, u), lerp(az, bz, u)];

          const air = returning
            ? 4 * reset * (1 - reset)
            : lift;

          frog.position = [x, .676 + .82 * air, z];

          frog.rotation = [
            -.41 + .15 * air,
            -.12 * x,
            -.065 * air * (bx - ax)
          ];

          frog.scale = [
            1 - .085 * air,
            1 + .13 * air,
            1
          ];

          shade.position = [x, .684 - .3 * air, z];
          shade.opacity = .28 - .17 * air;

          trail.forEach((dots, k) => {
            dots.forEach((dot, j) => {
              dot.visible = t >= 3
                || (t > 2 && n + u >= k + .18 + .08 * j);
            });
          });

          // The ruler extends to five and subsequently contracts to four.

          const length = 4
            + ease(t, 1, 1.16)
            - ease(t, 2, 2.14);

          rail.scale = [.474 * length + .19, 1, 1];

          marks.forEach((block, i) => {
            const size = clamp(length - i);

            block.visible = size > 0;
            block.scale = [size, 1, 1];

            block.position = [
              (i - (length - 1) / 2) * .474,
              .554,
              0
            ];

            block.color = i < stride * u && !returning
              ? brass
              : '#cd8642';
          });

          // Derive every visited stone from the number of completed jumps.

          const landed = n + +(u === 1);
          const sink = ease(t, 3, 3.22);

          stones.forEach(({ rock, base, top, ring, bead }, i) => {
            // Five is its own multiplicative inverse modulo twelve.

            const order = five ? i * 5 % 12 : i / 4;

            let visited;

            if (t <= 1) {
              visited = i === 10 || (i === 2 && landed === 1);
            } else if (returning) {
              visited = reset < .5
                ? i === 10 || i === 2
                : i === 0;
            } else if (five) {
              visited = order <= landed;
            } else {
              visited = t < 2.07
                || (i % 4 === 0 && (t >= 3 || order <= landed));
            }

            const missed = i % 4 !== 0 ? sink : 0;

            rock.position[1] = -.247 * missed;

            base.color = mix('#af805b', water, missed);

            top.color = visited
              ? '--secret'
              : mix(cream, water, .67 * missed);

            ring.visible = visited || i === 1;
            ring.color = i === 1 ? '#ffb32b' : cream;

            const distance = (i - from + 12) % 12 || 12;
            const lit = !returning && distance <= stride * u;

            bead.color = lit ? '#ffb329' : '#42878f';

            bead.scale = lit
              ? [1.36, 1.5, 1.36]
              : [1, 1, 1];
          });
        }
      };
    }
  });
})();
