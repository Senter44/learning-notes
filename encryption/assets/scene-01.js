(() => {
  'use strict';

  window.Scene3D.define({
    id: '01',

    camera: {
      yaw: -.09,
      pitch: .19,
      yawRange: [-.48, .48],
      pitchRange: [.04, .49]
    },

    bounds: [
      [-3.12, .02, -.58, 3.12, 2.35, .89],
      [-3.04, 2.25, -.52, 3.04, 5.06, .28],
      [-2.88, 2.43, .28, -.25, 4.94, .76]
    ],

    steps: [
      {
        ms: 1600,
        caption: 'Some letters appear more often than others.',
        alt: 'A strip slides into the press. Four A blocks, two Bs and one C stack up.'
      },
      {
        ms: 1650,
        caption: 'The wheel moves three clicks along the alphabet.',
        alt: 'The key turns a wheel with 26 stops. Three brass markers pass the pointer.'
      },
      {
        ms: 3500,
        caption: 'Each letter prints three places further along the alphabet.',
        alt: 'Under ABACABA, the press stamps DEDFDED. Each A becomes D.'
      },
      {
        ms: 1900,
        caption: 'The letters change, but their counts stay the same.',
        alt: 'Four Ds rise beside four As, two Es beside two Bs, and one F beside C.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, torus, shadow,
      series, PI, TAU, ease, pulse, clamp
    }) {
      const { cream, brass, rod } = props;

      const wood = '#ae603a';
      const honey = '#e6a564';
      const ink = '#352c41';

      const colors = [
        '#19887d', '#6952ad', '#c5751f',
        '#ca4954', '#3376bd', '#348044'
      ];

      // ABACABA shifted three alphabet positions becomes DEDFDED.

      const message = [0, 1, 0, 2, 0, 1, 0];
      const shift = 3;
      const tick = TAU / 26;
      const slot = i => (i - 3) * .77;

      function disc(parent, x, y, z, r, h, color, layer) {
        const d = at(cylinder(parent, r, h, color, 40), x, y, z);

        d.rotation[0] = PI / 2;
        d.layer = layer;

        return d;
      }

      // Raised type on the paper and in the counting tray.
      // Each pair of digits describes a point on an eight-unit grid.

      const strokes = [
        ['004880', '2363'],
        ['00085877655404', '5473715000'],
        ['781807011070'],
        ['00084876624000'],
        ['78080070', '0454'],
        ['780800', '0454']
      ];

      function type(parent, letter, size) {
        const block = group(parent, {
          scale: [size, size, size]
        });

        box(block, .92, .92, .13, colors[letter], .065);

        const face = group(block, { layer: 1 });

        for (const path of strokes[letter]) {
          let last;

          for (let i = 0; i < path.length; i += 2) {
            const point = [
              (+path[i] - 4) * .066,
              (+path[i + 1] - 4) * .08,
              .086
            ];

            if (last) {
              rod(face, last, point, .058, cream, 8);
            }

            const joint = at(
              cylinder(face, .058, .052, cream, 8),
              ...point
            );

            joint.rotation[0] = PI / 2;
            last = point;
          }
        }

        return block;
      }

      // Wooden printing cabinet and recessed counting tray.

      shadow(root, 0, .04, 4.16, 1.45, .36);

      at(box(root, 6.06, 4.88, .79, wood, .21),
        0, 2.51, -.15).layer = -16;

      at(box(root, 5.92, 4.7, .19, honey, .09),
        0, 2.55, .21).layer = -15;

      at(box(root, 6.22, .32, 1.31, wood, .14),
        0, .18, .05).layer = -4;

      at(box(root, 3.05, 2.34, .16, ink, .075),
        1.34, 3.64, .34).layer = -5;

      // The upper cabinet conceals the paper before it feeds through.

      at(box(root, 5.94, 2.65, .11, honey, .05),
        0, 3.56, .291).layer = -6;

      // Alphabet wheel with twenty-six physical stops.

      const axle = at(group(root), -1.56, 3.63, .34);

      disc(axle, 0, 0, 0, 1.24, .15, wood, -4);

      const wheel = group(axle);

      disc(wheel, 0, 0, .1, 1.16, .14, ink, -3);
      disc(wheel, 0, 0, .185, .84, .08, '--secret', -2);

      const ring = at(
        torus(wheel, .81, .04, brass, 40, 6),
        0, 0, .24
      );

      ring.rotation[0] = PI / 2;

      series(26, i => {
        const a = i * tick;

        const notch = at(
          box(
            wheel,
            .105, .2, .062,
            i > 0 && i <= shift ? brass : cream,
            .025
          ),
          -Math.sin(a),
          Math.cos(a),
          .207
        );

        notch.rotation[2] = a;
      });

      at(props.key(wheel, undefined, brass),
        0, 0, .3).layer = 2;

      const pointer = at(
        box(axle, .22, .22, .15, '#d84a35', .046),
        0, 1.25, .28
      );

      pointer.rotation[2] = PI / 4;
      pointer.layer = 4;

      // Two lines of type share the same perforated paper strip.

      const strip = group(root, { layer: -12 });

      box(strip, 5.78, 1.65, .084, cream, .04);

      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          disc(
            strip,
            s * 2.72,
            (j - 2.5) * .255,
            .048,
            .054,
            .012,
            wood,
            1
          );
        }
      }

      const counts = [0, 0, 0];

      const letters = message.map((letter, i) => {
        const level = counts[letter]++;

        const input = at(
          type(strip, letter, .71),
          slot(i), .38, .084
        );

        const output = at(
          type(strip, letter + shift, .71),
          slot(i), -.38, .084
        );

        input.layer = output.layer = 2;

        // Every occurrence supplies one block to each matching stack.

        const pair = [0, 1].map(side => {
          const chip = type(root, letter + side * shift, .46);

          chip.layer = 1;

          return {
            chip,
            x: 1.34 + (letter - 1) * .99 + (side - .5) * .45
          };
        });

        return { output, level, pair };
      });

      for (let i = 0; i < 3; i++) {
        at(box(root, .92, .092, .29, brass, .044),
          1.34 + (i - 1) * .99, 2.73, .46).layer = 2;
      }

      // Paper guides and travelling printing head.

      for (const y of [.39, 2.22]) {
        rod(root,
          [-3, y, .48],
          [3, y, .48],
          .092, brass).layer = 10;

        for (const s of [-1, 1]) {
          disc(root, s * 2.95, y, .49, .147, .25, wood, 11);
        }
      }

      const head = group(root, { layer: 12 });

      at(box(head, .6, .25, .36, '--secret', .084),
        0, .39, .64);

      const shoe = group(head, { layer: 1 });

      at(box(shoe, .24, .44, .16, props.steel, .06),
        0, .62, 0);

      at(box(shoe, .69, .69, .21, wood, .1),
        0, .91, 0).layer = 1;

      disc(shoe, 0, .91, .13, .22, .1, brass, 2);

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. Feed the paper and count its original letters.

          strip.position = [
            0,
            1.29 + .95 * (1 - ease(t, 0, .46)),
            .39
          ];

          // Step 2. Three separate clicks select the fixed substitution.

          let clicks = 0;

          for (let i = 0; i < shift; i++) {
            clicks += ease(t, 1.04 + i * .3, 1.28 + i * .3);
          }

          wheel.rotation = [0, 0, -tick * clicks];

          // Step 3. The head advances, presses and releases each letter.

          const run = 7 * clamp(t - 2);
          const index = Math.min(6, Math.floor(run));
          const phase = run - index;
          const press = pulse(phase, .25, .46, .56, .77);

          head.visible = t > 2 && t < 3;
          head.opacity = pulse(t, 2, 2.035, 2.97, 3);

          head.position = [
            slot(index) - (index ? .77 * (1 - ease(phase, 0, .25)) : 0),
            0,
            0
          ];

          shoe.position = [0, 0, .77 - .16 * press];

          letters.forEach(({ output, level, pair }, i) => {
            output.visible = run >= i + .46;

            // Step 4. The substituted letters form equal-height partners
            // beside the original stacks.

            pair.forEach(({ chip, x }, side) => {
              const start = side
                ? 3.04 + level * .17 + i * .023
                : .33 + i * .075;

              const rise = ease(t, start, start + .22);

              chip.visible = rise > 0;

              chip.position = [
                x,
                2.78 + level * .477 + .224 * rise,
                .49
              ];

              chip.scale = [.46, .46 * rise, .46];
            });
          });
        }
      };
    }
  });
})();
