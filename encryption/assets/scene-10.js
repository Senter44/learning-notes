(() => {
  'use strict';

  window.Scene3D.define({
    id: '10',

    camera: {
      yaw: -.08,
      pitch: .59,
      yawRange: [-.76, .76],
      pitchRange: [.37, 1.04]
    },

    bounds: [
      [-2.61, 0, -1, 2.61, 1.32, 1],
      [-1.2, 0, -2.12, 1.2, 1.32, 2.12],
      [-2.32, 1.32, -.32, 2.32, 3.58, .34],
      [-1.67, 1.14, -.66, 1.67, 3.54, .66]
    ],

    steps: [
      {
        ms: 3100,
        caption: 'Both people start with the same public colour.',
        alt: 'A yellow jug fills two cups with equal amounts of yellow paint.'
      },
      {
        ms: 1800,
        caption: 'Each person adds a secret colour.',
        alt: 'A red dropper makes orange on the left. Blue makes green on the right.'
      },
      {
        ms: 1900,
        caption: 'They exchange their mixtures in public.',
        alt: 'The orange and green cups swap places. Both private droppers stay put.'
      },
      {
        ms: 1900,
        caption: 'Both make the same secret without sending it.',
        alt: 'Each person adds their original colour to the other mixture. Both cups turn teal.'
      }
    ],

    build({
      root, props, at, group, sphere, cylinder,
      ease, pulse, mix, lerp, PI
    }) {
      // These predetermined mixtures illustrate agreement.
      // The physical paint analogy makes no security claim.

      const yellow = mix('--public', '#ffda37', .84);
      const pigments = ['#ea5366', '#367edb'];
      const blends = ['#f48233', '#75af48'];
      const final = mix('--secret', '#21b8a6', .43);

      const jug = props.jug(root, yellow);
      jug.layer = 10;

      const stream = cylinder(root, .067, 1, yellow, 12);
      stream.layer = 2;

      const sides = [-1, 1].map((s, i) => {
        // Stations remain fixed. Only their cups travel.

        const station = at(group(root), s * 1.58, 0, 0);

        const pen = props.dropper(station, pigments[i]);
        pen.layer = 9;

        const drop = sphere(station, .104, pigments[i], 12);
        drop.layer = 2;

        const cup = props.cup(root);

        return { cup, pen, drop, s, i };
      });

      return {
        pose(step, p) {
          // Absolute time makes every adjacent step boundary identical.

          const t = step + p;

          // Step 1. Turn the jug between two equal pours.

          const turn = ease(t, .405, .59);

          const tilt =
            pulse(t, 0, .105, .35, .43)
            + pulse(t, .57, .65, .91, 1);

          const angle = -.78 * tilt;
          const yaw = PI * (1 - turn);

          const x = lerp(-.56, .56, turn);
          const y = 2.32 + .27 * (1 - tilt);
          const park = ease(t, .91, 1);

          jug.position = [
            x * (1 - park),
            y - .49 * park,
            -.19 * park
          ];

          jug.rotation = [0, yaw, angle * Math.cos(yaw)];
          jug.opacity = 1 - ease(t, 1, 1.19);
          jug.visible = t < 1.19;

          const pour =
            pulse(t, .105, .14, .315, .35)
            + pulse(t, .65, .685, .875, .91);

          const tipY =
            y + .55 * Math.cos(angle) + .88 * Math.sin(angle);

          const fillA = ease(t, .113, .35);
          const fillB = ease(t, .66, .91);
          const bottom = .17 + .895 * .73 * (t < .5 ? fillA : fillB);

          stream.visible = pour > 0;

          stream.position = [
            t < .5 ? -1.58 : 1.58,
            (tipY + bottom) / 2,
            0
          ];

          stream.scale = [pour, tipY - bottom, pour];

          // Step 3. Two semicircular paths keep the cups apart.

          const swap = ease(t, 2, 3);

          const arc = swap === 0 || swap === 1
            ? 0
            : Math.sin(PI * swap);

          // Steps 2 and 4. Each cup retains its own mixture as it travels.

          const first = ease(t, 1.49, 1.94);
          const second = ease(t, 3.49, 3.94);

          for (const { cup, pen, drop, s, i } of sides) {
            cup.layer = arc > .2 ? s * 6 : 0;

            cup.position = [
              s * 1.58 * Math.cos(PI * swap),
              0,
              s * 1.11 * arc
            ];

            const color = mix(
              mix(yellow, blends[i], first),
              final,
              second
            );

            cup.fill(
              .73 * (i ? fillB : fillA) + .12 * first + .13 * second,
              color
            );

            const lower =
              pulse(t, 1, 1.26, 1.64, 2)
              + pulse(t, 3, 3.26, 3.64, 4);

            const squeeze =
              pulse(t, 1.22, 1.32, 1.43, 1.57)
              + pulse(t, 3.22, 3.32, 3.43, 3.57);

            pen.position = [0, 1.84 - .33 * lower, 0];
            pen.rotation = [0, 0, -s * .227];
            pen.visible = t > 1;
            pen.opacity = ease(t, 1, 1.17);
            pen.squeeze(squeeze);

            const fall =
              ease(t, 1.31, 1.51)
              + ease(t, 3.31, 3.51)
              - ease(t, 2, 2.1);

            const size =
              pulse(t, 1.23, 1.32, 1.47, 1.53)
              + pulse(t, 3.23, 3.32, 3.47, 3.53);

            drop.visible = size > 0;

            drop.position = [
              0,
              lerp(1.48, t < 3 ? .83 : .94, fall),
              0
            ];

            drop.scale = [size, 1.36 * size, size];
          }
        }
      };
    }
  });
})();
