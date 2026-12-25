(() => {
  'use strict';

  // SHA-256 of the UTF-8 inputs, without trailing newlines.
  // The book contains "Cipher Atlas" repeated 4096 times.
  // The two sheets represent "abc" and "abd".

  const hashes = [
    'f873b186468a3f838a996f9e70500e397b2758dc3d01cf3394e2a019ac2c06e4',
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    'a52d159f262b2c6ddb724a61840befc36eb30c88877a4030b65cbe86298449c9'
  ];

  window.Scene3D.define({
    id: '06',

    camera: {
      yaw: .055,
      pitch: .32,
      yawRange: [-.38, .38],
      pitchRange: [.14, .61]
    },

    bounds: [
      [-2.54, 0, -.86, 2.54, 3.96, .41],
      [-2.41, .1, .28, 2.41, 2.83, 1.05],
      [-2.4, .38, .43, 2.4, 2.75, 1.52],
      [-1.93, 2.7, .32, 1.93, 3.88, .86]
    ],

    steps: [
      {
        ms: 2300,
        caption: 'The press reads a whole book and prints a small fingerprint.',
        alt: 'A scanner passes over an intact book. Each 8 by 8 tile shows the first 64 bits of SHA-256, read across each row from the top. Light squares mean one.'
      },
      {
        ms: 2350,
        caption: 'Even a three-letter message gets a fingerprint the same size.',
        alt: 'The book slides out intact. A sheet representing abc goes in. Its tile shows the first 64 bits of SHA-256 in the same space.'
      },
      {
        ms: 2850,
        caption: 'Changing one letter can change many squares in the fingerprint.',
        alt: 'A changed ink mark represents editing abc to abd. The original tile moves left. A new tile turns over on the right. Each shows the first 64 bits of SHA-256.'
      },
      {
        ms: 1800,
        caption: 'Different fingerprints mean the messages must differ.',
        alt: 'Of the first 64 SHA-256 bits, 28 differ. Those squares rise in both tiles. Matching fingerprints would not prove the messages identical.'
      }
    ],

    build({
      root, props, group, at, box, cylinder,
      shadow, series, ease, pulse, PI
    }) {
      const { brass, cream, steel, rod } = props;

      const ink = '#282642';

      // Read the displayed prefix most significant bit first.

      const bits = hashes.map(hex => series(64, i =>
        (parseInt(hex[i >> 2], 16) >> (3 - i % 4)) & 1
      ));

      shadow(root, 0, 0, 3.33, 1.69, .34);

      at(box(root, 5.04, 3.63, 1.01, '#bd7543', .19),
        0, 1.89, -.32).layer = -6;

      at(box(root, 5.08, .23, 1.27, '#955535', .11),
        0, .13, -.21).layer = -5;

      for (const x of [-1.22, 1.22]) {
        at(box(root, 2.32, 2.57, .15, ink, .075),
          x, 1.54, .22).layer = -4;

        for (const s of [-1, 1]) {
          rod(
            root,
            [x + s * 1.09, .35, .36],
            [x + s * 1.09, 2.85, .36],
            .045,
            steel
          ).layer = -3;
        }
      }

      const head = at(
        group(root, { layer: 4 }),
        0, 3.34, .02
      );

      box(head, 5.04, 1.07, 1.2, '--proof', .19);

      at(box(head, 4.89, .095, .16, brass, .04),
        0, -.45, .61).layer = 1;

      for (const x of [-2.17, 2.17]) {
        const bolt = at(
          cylinder(head, .094, .07, brass),
          x, .04, .64
        );

        bolt.rotation[0] = PI / 2;
        bolt.layer = 2;
      }

      // A thumbprint in raised, interrupted ridges on the housing.

      for (let j = 0; j < 4; j++) {
        const r = .078 + .086 * j;

        const path = series(16, i => {
          const a = -.51 + (PI + .87) * i / 15;

          return [
            r * Math.cos(a),
            -.024 + r * Math.sin(a),
            .661
          ];
        });

        for (let i = 1; i < path.length; i++) {
          rod(head, path[i - 1], path[i], .023, cream, 7).layer = 2;
        }

        const [x, y, z] = path[0];

        rod(head,
          [x, y, z],
          [x - .075, -.31, z],
          .023, cream, 7).layer = 2;
      }

      // Bound book with separate covers, pages, spine and bookmark.

      const book = group(root);

      for (const z of [-.2, .2]) {
        at(box(book, 1.88, 2.26, .09, '--secret', .04),
          0, 0, z);
      }

      box(book, 1.79, 2.14, .35, cream, .06);

      at(box(book, .22, 2.27, .51, '#27635c', .1),
        -.86, 0, 0).layer = 1;

      for (const y of [-.84, -.69, .69, .84]) {
        at(box(book, .24, .064, .53, brass, .03),
          -.86, y, 0).layer = 2;
      }

      const cover = at(
        group(book, { layer: 2 }),
        .06, .18, .26
      );

      box(cover, 1.11, .89, .035, brass);

      at(box(cover, .99, .77, .03, '--secret'),
        0, 0, .03).layer = 1;

      const diamond = at(
        box(cover, .36, .36, .04, cream),
        0, 0, .06
      );

      diamond.rotation[2] = PI / 4;
      diamond.layer = 2;

      at(box(book, .18, .44, .055, '#e45e4f'),
        .53, -1.01, .13).layer = 1;

      // The small mark represents the edited character.
      // It changes shape as well as colour.

      const sheet = group(root, { layer: 6 });

      box(sheet, 1.79, 2.22, .067, cream, .033);

      for (let i = 0; i < 5; i++) {
        const w = [1.27, .93, 1.19, 1.32, .74][i];

        at(box(sheet, w, .069, .03, '#74698c'),
          -.66 + w / 2, .71 - .258 * i, .052).layer = 1;
      }

      const changed = at(
        box(sheet, .24, .24, .047, '--attack', .022),
        .43, -.69, .065
      );

      changed.rotation[2] = PI / 4;
      changed.layer = 2;

      const dot = at(
        cylinder(sheet, .142, .048, '--proof'),
        .43, -.69, .065
      );

      dot.rotation[0] = PI / 2;
      dot.layer = 2;

      const bar = group(root, { layer: 9 });

      box(bar, 2.28, .19, .23, brass, .09);

      at(box(bar, 1.98, .054, .05, '#baffed'),
        0, -.063, .122).layer = 1;

      // Each fingerprint is an equal-sized frame with 64 movable caps.
      // An amber stem becomes visible beneath a differing bit.

      function tile() {
        const frame = group(root);

        box(frame, 2.13, 2.13, .16, brass, .079);

        at(box(frame, 2.03, 2.03, .07, ink, .035),
          0, 0, .097).layer = 1;

        const cells = series(64, i => {
          const x = (i % 8 - 3.5) * .242;
          const y = (3.5 - (i >> 3)) * .242;

          const base = at(
            box(frame, .229, .229, .08, '#ffad38'),
            x, y, .16
          );

          const top = at(
            box(frame, .217, .217, .046, cream),
            x, y, .212
          );

          base.layer = 2;
          top.layer = 3;

          return { base, top };
        });

        return { frame, cells };
      }

      const original = tile();
      const output = tile();

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. The book enters intact.
          // Step 2. It comes back out before the sheet is loaded.

          const enter = ease(t, 0, .26);
          const exit = ease(t, 1, 1.26);

          book.visible = exit < 1;
          book.opacity = 1 - ease(t, 1.11, 1.26);

          book.position = [
            -1.22,
            1.54,
            .61 + .37 * (1 - enter + exit)
          ];

          book.rotation = [
            0,
            -.31 * (1 - enter + exit),
            0
          ];

          const load = ease(t, 1.24, 1.47);
          const edit = ease(t, 2.05, 2.26);
          const park = ease(t, 2.54, 2.76);
          const compare = ease(t, 3, 3.43);

          sheet.visible = load > 0;
          sheet.opacity = load;

          sheet.position = [
            -1.22,
            1.54 + 1.82 * park,
            .58 + .32 * (1 - load) + .19 * park
          ];

          const size = 1 - .58 * park;

          sheet.scale = [size, size, size];
          sheet.rotation = [0, .24 * (1 - load), 0];

          dot.visible = edit < .5;
          changed.visible = edit >= .5;

          const pop = 1 + 3.2 * edit * (1 - edit);

          dot.scale = [pop, 1, pop];
          changed.scale = [pop, pop, 1];

          // The reading bar passes over each input without consuming it.

          const scan =
            pulse(t, .27, .59, .64, .81)
            + pulse(t, 1.48, 1.75, 1.8, 1.96)
            + pulse(t, 2.27, 2.51, 2.52, 2.65);

          bar.position = [-1.22, 2.76 - 2.4 * scan, .94];
          bar.visible = park < 1;
          bar.opacity = 1 - park;

          // Step 3 retains the original fingerprint for comparison.
          // The replacement changes its face when it turns edge-on.

          const slide = ease(t, 2.68, 2.96);
          const flip = ease(t, 2.61, 2.96);

          const print =
            ease(t, .58, .94)
            - ease(t, 1, 1.24)
            + ease(t, 1.73, 1.99);

          for (const part of [original, output]) {
            const left = part === original;
            const { frame, cells } = part;

            const index = left
              ? 1
              : t < 1.5 ? 0 : flip < .5 ? 1 : 2;

            const f = left ? 0 : flip;
            const lift = 4 * f * (1 - f);
            const s = left ? 1 : print;

            frame.visible = left ? t > 2.61 : s > 0;
            frame.layer = left ? 1 : 5;

            frame.position = [
              1.22 - (left ? 2.44 * slide : 0),
              1.54 + .16 * compare + .59 * (1 - s),
              .49 + (left ? .18 * slide : .18)
                + .24 * compare + .12 * lift
            ];

            frame.scale = [s, s, 1];

            frame.rotation = [
              -.32 * compare,
              PI * (f < .5 ? f : f - 1),
              0
            ];

            // Step 4. Raise precisely the positions where the two
            // displayed SHA-256 prefixes disagree.

            cells.forEach(({ base, top }, i) => {
              const delay = .042 * (i >> 3);

              const rise = (bits[1][i] ^ bits[2][i])
                * ease(t, 3.41 + delay, 3.69 + delay);

              base.visible = rise > 0;
              base.scale[2] = 1 + 1.65 * rise;
              base.position[2] = .16 + .066 * rise;

              top.scale = [
                1 - .22 * rise,
                1 - .22 * rise,
                1
              ];

              top.position[2] = .212 + .132 * rise;

              top.color = bits[index][i]
                ? '#fff3cf'
                : '#48449b';
            });
          }
        }
      };
    }
  });
})();
