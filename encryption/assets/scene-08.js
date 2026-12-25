(() => {
  'use strict';

  // First 24 output bits from HKDF-SHA-256, grouped into eight cuts.
  // IKM = 00 01 ... 1f, empty salt, 32 output bytes.
  // The two info strings are encoded as UTF-8 without terminators.
  // These fixed example inputs are for display only.

  const prefix = {
    mail: 0x7b01b7,
    'read-receipt': 0xc23f0a
  };

  window.Scene3D.define({
    id: '08',

    camera: {
      yaw: -.09,
      pitch: .24,
      yawRange: [-.46, .46],
      pitchRange: [.1, .55]
    },

    bounds: [
      [-2.45, 0, -1, 2.45, 4.26, .4],
      [-2.32, .11, .31, 2.32, 2.87, .82],
      [-2.5, 2.78, .27, 2.23, 4.22, 1.02]
    ],

    steps: [
      {
        ms: 1650,
        caption: 'The machine starts with one strong secret.',
        alt: 'A teal master key slides into the workshop and stays there. The three output racks are empty.'
      },
      {
        ms: 2050,
        caption: 'The sealed envelope asks for a key to protect mail.',
        alt: 'A sealed envelope clicks into the holder. A long key emerges. Its teeth show the first 24 bits of an HKDF example.'
      },
      {
        ms: 2150,
        caption: 'The open envelope asks for a different key for read receipts.',
        alt: 'The master stays put. Changing the purpose changes the pattern cut into the second key.'
      },
      {
        ms: 2200,
        caption: 'Repeat the same instructions with the same secret and the first key returns.',
        alt: 'The sealed envelope returns. The top and bottom keys have identical cuts. The middle key has different teeth.'
      }
    ],

    build({
      root, props, at, group, box, cylinder, torus,
      shadow, series, ease, pulse, mix, PI
    }) {
      const { cream, steel, brass, rod } = props;

      const ink = '#302b42';
      const wood = '#ae643c';
      const jade = mix('--secret', '#3dd4b5', .56);

      shadow(root, 0, 0, 3.32, 1.71, .36);

      at(box(root, 4.78, 4.1, 1.27, wood, .23),
        0, 2.11, -.34).layer = -6;

      for (const y of [.14, 4.12]) {
        at(box(root, 4.9, .26, 1.39, '#e69b58', .12),
          0, y, -.31).layer = -5;
      }

      // Three recessed shelves keep all derived keys visible together.

      at(box(root, 4.47, 2.54, .12, ink, .06),
        0, 1.54, .32).layer = -4;

      const rack = i => 2.42 - .82 * i;

      for (const i of [0, 1, 2]) {
        at(box(root, 3.94, .068, .23, '#966045', .03),
          .15, rack(i) - .47, .46).layer = -2;
      }

      // The master key remains captive throughout all three derivations.

      const master = props.key(root, [.23, .11, .26, .16]);

      master.scale = [1.26, 1.26, 1.26];
      master.layer = 1;

      at(box(root, .69, .95, .48, brass, .17),
        -.23, 3.42, .52).layer = 2;

      at(box(root, .105, .65, .11, ink, .05),
        -.526, 3.41, .768).layer = 3;

      at(box(root, 1.91, 1.13, .18, ink, .08),
        1.23, 3.43, .37).layer = 1;

      // The purpose plates represent distinct HKDF info values.
      // One protects mail. The other protects read receipts.

      function plate(open) {
        const plaque = group(root, { layer: 5 });

        box(
          plaque,
          1.75, 1.01, .14,
          open ? '--math' : '--proof',
          .07
        );

        if (!open) {
          const letter = at(
            props.envelope(plaque),
            0, 0, .12
          );

          letter.scale = [.53, .53, .53];
          letter.layer = 1;
        } else {
          for (const s of [-1, 1]) {
            rod(
              plaque,
              [s * .61, .06, .11],
              [0, .444, .11],
              .034,
              brass
            ).layer = 1;
          }

          at(box(plaque, .93, .59, .05, '#fffdf4'),
            0, .064, .15).layer = 2;

          for (const y of [.18, .27]) {
            at(box(plaque, .64, .034, .025, '#69688f'),
              0, y, .19).layer = 3;
          }

          at(box(plaque, 1.25, .47, .064, cream),
            0, -.17, .22).layer = 4;

          for (const s of [-1, 1]) {
            rod(
              plaque,
              [s * .59, -.37, .26],
              [0, -.064, .26],
              .018,
              '#c68850'
            ).layer = 5;
          }
        }

        return plaque;
      }

      const closed = plate(false);
      const open = plate(true);

      // Small brass cutter at the mouth of the machine.

      const cutter = at(
        group(root, { layer: 7 }),
        -2.02, 2.39, .58
      );

      box(cutter, .46, .82, .4, steel, .13);

      at(box(cutter, .115, .69, .1, ink, .04),
        .168, 0, .205).layer = 1;

      const wheel = at(
        group(cutter, { layer: 2 }),
        -.066, 0, .24
      );

      const hub = cylinder(wheel, .142, .09, brass, 18);

      hub.rotation[0] = PI / 2;

      at(box(wheel, .175, .044, .025, wood),
        0, 0, .06).layer = 1;

      // A longer blade makes all eight independently derived cuts
      // readable. Three consecutive bits determine each tooth height.

      function makeKey(info) {
        const key = group(root, { layer: 3 });
        const bow = group(key);

        torus(bow, .28, .083, jade, 26, 7).rotation[0] = PI / 2;

        const band = at(
          torus(bow, .28, .023, cream, 26, 5),
          0, 0, .074
        );

        band.rotation[0] = PI / 2;
        band.layer = 1;

        const shaft = box(key, 1, .152, .15, jade, .05);

        const cuts = series(8, i => {
          const value = (prefix[info] >>> (21 - 3 * i)) & 7;
          const h = .122 + .039 * value;

          const tooth = at(
            box(key, .224, h, .129, jade, .032),
            0, -.5 * h, 0
          );

          return {
            tooth,
            offset: .19 + .31 * i
          };
        });

        return { key, bow, shaft, cuts };
      }

      const keys = [
        'mail',
        'read-receipt',
        'mail'
      ].map(makeKey);

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. Insert the master key once.

          const insert = ease(t, .06, .85);

          master.position = [
            -1.52 + .58 * insert,
            3.42,
            .579
          ];

          master.rotation = [
            0,
            0,
            -.086 * (1 - insert)
          ];

          // Steps 2 through 4. A plate turns edge-on before its
          // replacement appears. Returning to mail restores its inputs.

          const change =
            ease(t, 2.01, 2.36)
            + ease(t, 3.01, 3.36);

          const seat = ease(t, 1.01, 1.36);

          const out =
            pulse(t, 2, 2.18, 2.19, 2.37)
            + pulse(t, 3, 3.18, 3.19, 3.37);

          for (const panel of [closed, open]) {
            const back = change >= .5 && change < 1.5;

            panel.visible =
              seat > 0 && (panel === open) === back;

            panel.position = [
              1.23,
              3.43 + .24 * (1 - seat),
              .55 + .17 * out
            ];

            panel.scale = [seat, seat, seat];

            panel.rotation = [
              PI * (change - Math.round(change)),
              0,
              0
            ];
          }

          const feed = keys.map((_, i) =>
            ease(t, 1.39 + i, 1.95 + i)
          );

          wheel.rotation[2] =
            -4 * PI * (feed[0] + feed[1] + feed[2]);

          // Finished keys descend one shelf before the next emerges.
          // The first and third keys use the same pattern generator.

          keys.forEach(({ key, bow, shaft, cuts }, i) => {
            const down =
              (i < 1 ? ease(t, 2.04, 2.34) : 0)
              + (i < 2 ? ease(t, 3.04, 3.34) : 0);

            key.visible = feed[i] > 0;
            key.position = [0, rack(down), .617];

            const mouth = -1.86;
            const tip = mouth + 3.81 * feed[i];
            const center = tip - 3.24;
            const start = Math.max(mouth, center + .24);

            shaft.position[0] = (start + tip) / 2;
            shaft.scale[0] = tip - start;

            const reveal = ease(
              center,
              mouth - .27,
              mouth + .36
            );

            bow.visible = reveal > 0;
            bow.position[0] = center;
            bow.scale = [reveal, reveal, 1];

            for (const { tooth, offset } of cuts) {
              const x = tip - offset;

              tooth.visible = x > mouth;
              tooth.position[0] = x;
            }
          });
        }
      };
    }
  });
})();
