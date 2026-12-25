(() => {
  'use strict';

  // First 96 bits of two 256-byte ciphertexts, generated with the
  // same RSA-2048 public key using OAEP, SHA-256 and an empty label.
  // Both decrypt to the UTF-8 string "Cipher Atlas".

  const samples = [
    'a350b03a636804a469e442ec',
    '9eaf1c490e4e681faadfeaa1'
  ];

  window.Scene3D.define({
    id: '09',

    camera: {
      yaw: .1,
      pitch: .245,
      yawRange: [-.45, .45],
      pitchRange: [.11, .53]
    },

    bounds: [
      [-1.82, 0, -1.37, 1.82, 3.83, .44],
      [-1.59, 3, -.99, 1.61, 4.34, .52],
      [1.64, 1.95, -.75, 2.52, 3.95, .06],
      [-2.46, .21, .34, 2.52, 2.91, 1.64],
      [-1.54, 2.76, .34, 1.54, 4.36, 1.34]
    ],

    steps: [
      {
        ms: 1900,
        caption: 'Anyone can use the public key to send a short message.',
        alt: 'A sealed letter slips through the public slot. The mailbox retrieval door stays locked.'
      },
      {
        ms: 2750,
        caption: 'The owner uses the private key to recover the message.',
        alt: 'A teal key turns, the padlock opens and the shutter lifts. The same letter slides out.'
      },
      {
        ms: 3500,
        caption: 'RSA-OAEP adds fresh randomness each time it prepares a message for encryption.',
        alt: 'Two identical letters sit side by side. Dice represent fresh random seeds. Rollers wrap each letter differently before RSA encryption.'
      },
      {
        ms: 2100,
        caption: 'Encrypting the same message twice can give two different results.',
        alt: 'The wrappers turn over. Each grid shows the first 96 ciphertext bits from encrypting Cipher Atlas under the same RSA public key with OAEP. The mailbox illustrates access, not a security proof.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, torus,
      shadow, series, ease, pulse, PI, TAU
    }) {
      const { brass, cream, steel, rod } = props;

      const red = '#c54d40';
      const cherry = '#953930';
      const ink = '#30283c';

      const body = group(root);

      shadow(body, 0, -.18, 2.74, 1.85, .35);

      at(box(body, 3.48, 3.52, 1.71, red, .28),
        0, 1.87, -.49).layer = -9;

      at(box(body, 3.64, .29, 1.8, cherry, .14),
        0, .17, -.47).layer = -7;

      at(box(body, 3.56, .104, 1.76, brass, .05),
        0, .34, -.47).layer = -6;

      // A rounded crown, winged envelope badge and raised postal flag.

      const roof = at(
        cylinder(body, 1, 1.81, red, 40),
        0, 3.48, -.48
      );

      roof.rotation[0] = PI / 2;
      roof.scale = [1.74, 1, .83];
      roof.layer = -8;

      const badge = at(
        props.envelope(body),
        0, 3.683, .49
      );

      badge.scale = [.353, .353, .353];
      badge.layer = -7;

      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const w = .53 - .113 * i;

          at(box(body, w, .066, .056, brass, .027),
            s * (.5 + w / 2), 3.81 - .13 * i, .49).layer = -7;
        }
      }

      const flag = at(
        group(body),
        1.84, 2.19, -.29
      );

      rod(flag, [0, 0, 0], [0, 1.65, 0], .073, cherry);

      at(box(flag, .71, .49, .16, brass, .073),
        .29, 1.48, 0);

      at(box(flag, .41, .32, .32, red, .12),
        -.106, 0, 0);

      // The public slot and the private retrieval opening are separate.

      at(box(body, 2.89, .45, .12, brass, .06),
        0, 3.06, .465).layer = -6;

      at(box(body, 2.64, .265, .08, ink, .04),
        0, 3.06, .55).layer = -5;

      const posted = props.envelope(body);

      posted.layer = -4;

      // The letter passes behind the lip and the lower fascia.

      at(box(body, 3.32, 2.61, .25, red, .12),
        0, 1.62, .511).layer = -1;

      at(box(body, 2.91, .134, .33, brass, .065),
        0, 2.944, .63).layer = 0;

      at(box(body, 2.96, 2.13, .09, cherry, .045),
        0, 1.56, .653).layer = 0;

      at(box(body, 2.75, 1.92, .066, ink, .032),
        0, 1.56, .714).layer = 1;

      const shutter = at(
        group(body, { layer: 3 }),
        0, 2.55, .789
      );

      at(box(shutter, 2.8, 1.99, .13, red, .065),
        0, -.995, 0);

      for (const y of [-.23, -.51, -.79, -1.07, -1.35, -1.63]) {
        at(box(shutter, 2.62, .059, .049, cherry),
          0, y, .08).layer = 1;
      }

      at(box(shutter, .95, .137, .18, brass, .06),
        -.32, -1.68, .15).layer = 2;

      const lock = props.padlock(body);

      lock.layer = 8;
      lock.scale = [.84, .84, .84];

      const owner = props.key(body, [.19, .29, .11, .23]);

      owner.layer = 12;

      // The dice symbolise independently chosen random OAEP seeds.
      // Their visible pips are illustrative, not the actual seed values.

      function die(parent, count, color) {
        const d = group(parent);

        box(d, .71, .71, .71, color, .126);

        const positions = [
          [0, 0],
          [-1, 1],
          [1, -1],
          [1, 1],
          [-1, -1]
        ];

        for (let i = 0; i < count; i++) {
          const [x, y] = positions[i];

          const pip = at(
            cylinder(d, .062, .026, cream, 12),
            x * .184, y * .184, .36
          );

          pip.rotation[0] = PI / 2;
          pip.layer = 1;
        }

        for (const s of [-1, 1]) {
          at(cylinder(d, .063, .028, cream, 12),
            s * .142, .36, s * .142).layer = 1;
        }

        return d;
      }

      // Both envelopes have exactly the same original appearance.
      // The ribbons illustrate randomised encoding. The reverse faces
      // display actual ciphertext prefixes from the two encryptions.

      const pair = samples.map((hex, i) => {
        const side = i ? 1 : -1;
        const color = i ? '--math' : '--proof';

        const letter = group(root, { layer: 16 });
        const front = props.envelope(letter);

        const wrap = group(letter, { layer: 4 });

        box(wrap, 2.44, 1.46, .09, color, .043);

        at(box(wrap, .39, 1.46, .043, brass),
          .35 * side, 0, .063).layer = 1;

        for (let j = 0; j < (i ? 5 : 3); j++) {
          const stud = at(
            cylinder(wrap, .067, .023, ink, 10),
            .35 * side,
            (j - (i ? 2 : 1)) * .235,
            .095
          );

          stud.rotation[0] = PI / 2;
          stud.layer = 2;
        }

        const result = group(letter, { layer: 5 });

        box(result, 2.44, 1.46, .145, brass, .07);

        at(box(result, 2.33, 1.36, .04, ink),
          0, 0, .084).layer = 1;

        // Twelve columns and eight rows, most significant bit first.

        for (let j = 0; j < 96; j++) {
          const bit =
            parseInt(hex[j >> 2], 16) & (8 >> (j % 4));

          at(
            box(result, .168, .143, .024,
              bit ? cream : '#56509d'),
            (j % 12 - 5.5) * .188,
            (3.5 - Math.floor(j / 12)) * .163,
            .12
          ).layer = 2;
        }

        const dice = die(root, i ? 5 : 3, color);

        dice.layer = 24;

        const roller = group(root, { layer: 22 });

        rod(
          roller,
          [-1.207, 0, 0],
          [1.207, 0, 0],
          .068,
          steel
        );

        const drum = cylinder(roller, .178, 2.13, color, 24);

        drum.rotation[2] = PI / 2;

        for (const x of [-1.044, .32 * side, 1.044]) {
          const band = at(
            torus(roller, .177, .027, brass, 18, 6),
            x, 0, 0
          );

          band.rotation[2] = PI / 2;
        }

        at(box(roller, 2.07, .041, .041, cream),
          0, .17, 0).bias = .06;

        return {
          letter,
          front,
          wrap,
          result,
          dice,
          roller,
          side
        };
      });

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. Posting requires no private key.

          const send = ease(t, .09, .89);

          posted.visible = send < 1;

          posted.position = [
            0,
            3.598 - 1.5 * send,
            .78 - .28 * send
          ];

          posted.rotation = [
            -.24 * (1 - send),
            0,
            -.085 * (1 - send)
          ];

          // Step 2. Turn the private key before opening the shutter.
          // The retrieved envelope retains its original appearance.

          const approach =
            pulse(t, 1.02, 1.24, 1.41, 1.57);

          const turn =
            pulse(t, 1.24, 1.34, 1.39, 1.48);

          const unlock =
            pulse(t, 1.33, 1.48, 2.19, 2.29);

          const away =
            pulse(t, 1.49, 1.65, 2.15, 2.24);

          const lift =
            pulse(t, 1.61, 1.79, 2.02, 2.16);

          const split = ease(t, 2, 2.29);

          owner.visible = t > 1 && t < 1.58;

          owner.opacity =
            pulse(t, 1, 1.1, 1.46, 1.58);

          owner.position = [
            1.74 - .46 * approach,
            1.37,
            1.454
          ];

          owner.rotation = [1.38 * turn, 0, PI];

          lock.open(unlock);

          lock.position = [
            .68 + 1.16 * away,
            1.32 - .32 * away - .17 * split,
            1.089
          ];

          lock.rotation = [0, 0, -.18 * away];

          shutter.scale = [1, 1 - .96 * lift, 1];

          body.position = [0, 0, -.32 * split];

          // Step 3. Two copies of the same message receive fresh
          // randomness before encryption.

          pair.forEach(({
            letter, front, wrap, result, dice, roller, side
          }, i) => {
            const emerge = ease(t, 1.77, 1.99);

            const appear = i
              ? ease(t, 2.03, 2.26)
              : emerge;

            const roll = ease(t, 2.31, 2.58);
            const pass = ease(t, 2.61, 2.93);

            const flip = ease(
              t,
              3.04 + .11 * i,
              3.78 + .11 * i
            );

            const back = flip >= .5;
            const arc = 4 * flip * (1 - flip);

            const s = (1 - .1 * split) * appear;

            letter.visible = appear > 0;

            letter.position = [
              side * 1.18 * split,
              1.5 + .04 * split + .19 * arc,
              .84 + .54 * emerge - .26 * split + .15 * arc
            ];

            letter.scale = [s, s, s];

            letter.rotation = [
              -.14 - PI * (back ? flip - 1 : flip),
              0,
              0
            ];

            front.visible = !back;

            wrap.visible = !back && pass > 0;
            wrap.position = [0, .73 * (1 - pass), .204];
            wrap.scale = [1, pass, 1];

            // Step 4. Reveal two independently generated ciphertexts.

            result.visible = back;

            dice.visible = roll > 0;

            dice.position = [
              side * 1.18,
              2.983 + .21 * 4 * roll * (1 - roll),
              .79
            ];

            dice.scale = [roll, roll, roll];

            dice.rotation = [
              -TAU * (1 - roll) - .12,
              side * (.24 + PI * (1 - roll)),
              0
            ];

            const show =
              pulse(t, 2.48, 2.61, 2.93, 3);

            roller.visible = show > 0;

            roller.position = [
              side * 1.18,
              1.54 + .66 * (1 - 2 * pass),
              1.51
            ];

            roller.scale = [1, show, show];

            roller.rotation = [
              pass * 1.32 / .178,
              0,
              0
            ];
          });
        }
      };
    }
  });
})();
