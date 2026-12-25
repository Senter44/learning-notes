(() => {
  'use strict';

  // First eight bytes of ChaCha20 block 1, key 00 01 ... 1f.
  // The twelve-byte nonces begin with 01 and 02 respectively.
  // All remaining nonce bytes are zero.
  const samples = ['943f7beec4e39c2a', '8feae02842e72836'];

  const heart = [
    0x00, 0x66, 0xff, 0xff,
    0x7e, 0x3c, 0x18, 0x00
  ];

  window.Scene3D.define({
    id: '05',

    camera: {
      yaw: -.08,
      pitch: .26,
      yawRange: [-.49, .49],
      pitchRange: [.12, .58]
    },

    bounds: [
      [-2.44, 0, -1.04, 2.44, 4.22, .32],
      [-2.38, .06, .25, 2.38, 2.56, 1.08],
      [-2.23, 2.35, .3, 2.17, 4.06, .86]
    ],

    steps: [
      {
        ms: 1850,
        caption: 'A secret key and a public starting number set up the printer.',
        alt: 'A teal key slides in. The large amber dial selects a public nonce. The smaller counter points to block one.'
      },
      {
        ms: 2100,
        caption: 'The printer makes a block of tape, then advances its counter.',
        alt: 'Two drums turn. The tape shows the first 64 bits of a ChaCha20 block. The small counter advances to two.'
      },
      {
        ms: 2200,
        caption: 'Each bright square on the tape flips one square in the picture.',
        alt: 'The tape presses against the heart and lifts away. XOR has changed just the squares marked on the tape.'
      },
      {
        ms: 3900,
        caption: 'The same tape restores the picture. Each new message needs a fresh starting number.',
        alt: 'A second pass restores the heart. For another message under this key, the nonce changes, the counter resets and different tape appears.'
      }
    ],

    build({
      root, props, at, group, box, cylinder,
      shadow, series, ease, pulse, mix, PI, TAU
    }) {
      const { cream, brass, steel } = props;

      const ink = '#302b42';
      const wood = '#b46d43';
      const mint = mix('--secret', '#51ddbc', .57);

      // Each picture row is a byte. The leftmost square is its high bit.
      // Both passes use exactly the same eight keystream bytes.

      const rolls = samples.map(hex =>
        hex.match(/../g).map(v => parseInt(v, 16))
      );

      const encrypted = heart.map((v, r) => v ^ rolls[0][r]);
      const restored = encrypted.map((v, r) => v ^ rolls[0][r]);

      function disc(parent, x, y, z, r, color, layer) {
        const d = at(
          cylinder(parent, r, .085, color, 28),
          x, y, z
        );

        d.rotation[0] = PI / 2;
        d.layer = layer;

        return d;
      }

      // The wooden case carries two exposed printing drums, a public
      // nonce selector and a separate, smaller block counter.

      shadow(root, 0, 0, 3.25, 1.7, .34);

      at(box(root, 4.76, 4.08, 1.25, wood, .24),
        0, 2.08, -.4).layer = -5;

      at(box(root, 4.86, .22, 1.35, '#834833', .11),
        0, .14, -.36).layer = -4;

      at(box(root, 4.86, .26, 1.34, '#f0b26e', .13),
        0, 4.08, -.36).layer = -4;

      at(box(root, 4.55, 1.52, .15, '#f1b775', .07),
        0, 3.19, .26).layer = -3;

      at(box(root, 2.17, 1.27, .12, ink, .06),
        -1.14, 3.23, .38).layer = -2;

      const drums = [-1.65, -.64].map(x => {
        const wheel = at(group(root), x, 3.24, .5);

        disc(wheel, 0, 0, 0, .43, steel, 0);
        disc(wheel, 0, 0, .06, .34, '--proof', 1);
        disc(wheel, 0, 0, .12, .12, brass, 2);

        for (let j = 0; j < 8; j++) {
          const spoke = group(wheel);

          spoke.rotation[2] = TAU * j / 8;

          at(box(spoke, .155, .12, .13, steel, .035),
            0, .436, 0);

          if (!(j % 2)) {
            disc(spoke, 0, .235, .115, .06, cream, 2);
          }
        }

        return wheel;
      });

      function dial(x, y, r, count, color) {
        const face = at(group(root), x, y, .45);

        disc(face, 0, 0, 0, r, ink, 0);
        disc(face, 0, 0, .065, r * .89, color, 1);

        for (let i = 0; i < count; i++) {
          const a = TAU * i / count;

          disc(
            face,
            .69 * r * Math.sin(a),
            .69 * r * Math.cos(a),
            .12,
            r * .085,
            cream,
            2
          );
        }

        const arm = group(face, { layer: 3 });

        at(box(arm, r * .16, r * .62, .06, ink, .025),
          0, .24 * r, .19);

        disc(arm, 0, 0, .21, r * .18, cream, 1);

        return arm;
      }

      const nonce = dial(.61, 3.49, .46, 8, brass);
      const counter = dial(1.76, 3.44, .35, 4, '--proof');

      const key = props.key(root, [.23, .1, .27, .14]);

      key.layer = 4;

      at(box(root, .54, .56, .28, wood, .1),
        1.96, 2.7, .54).layer = 5;

      at(box(root, .1, .39, .12, ink, .04),
        1.73, 2.7, .7).layer = 6;

      // The tape and the picture share exactly the same grid spacing.

      const card = at(
        group(root, { layer: 2 }),
        1.14, 1.21, .47
      );

      const tape = group(root, { layer: 9 });

      const paper = box(tape, 2.12, 2.12, .07, mint, .035);

      box(card, 2.17, 2.17, .16, cream, .08);

      at(box(card, 1.95, 1.95, .04, ink),
        0, 0, .09).layer = 1;

      at(box(root, 2.28, .2, .48, ink, .09),
        -1.14, 2.35, .46).layer = 7;

      at(box(root, 2.17, .075, .14, brass, .035),
        -1.14, 2.415, .73).layer = 8;

      const cells = series(64, i => {
        const r = i >> 3;
        const mask = 128 >> (i % 8);

        const x = (i % 8 - 3.5) * .234;
        const y = (3.5 - r) * .234;

        const pixel = at(
          box(card, .212, .212, .046, cream),
          x, y, .14
        );

        const bit = at(
          box(tape, .207, .207, .035, ink),
          x, y, .054
        );

        pixel.layer = 2;
        bit.layer = 1;

        return { pixel, bit, r, mask, y };
      });

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. Insert the secret and select the public nonce.

          const insert = ease(t, .03, .57);

          key.position = [.49 + .82 * insert, 2.71, .59];
          key.rotation = [0, 0, -.13 * (1 - insert)];

          // Steps 2 and 4. Feed a sample from the first block.
          // Changing the nonce allows the block counter to start again.

          const reset = ease(t, 3.56, 3.72);
          const print = ease(t, 1.06, 1.88);
          const fresh = ease(t, 3.73, 3.98);
          const retract = ease(t, 3.43, 3.58);

          const feed = print - retract + fresh;

          nonce.rotation[2] =
            -PI / 4 * (ease(t, .54, .94) + reset);

          counter.rotation[2] =
            -PI / 2 * (
              1 + ease(t, 1.82, 2)
              - reset + ease(t, 3.94, 4)
            );

          drums.forEach((d, i) => {
            d.rotation[2] =
              (i ? PI / 8 : 0) + (i ? -1 : 1) * TAU * feed;
          });

          // The same physical tape makes both passes.
          // It becomes translucent at contact so the flips remain visible.

          const pass =
            pulse(t, 2, 2.36, 2.61, 2.99)
            + pulse(t, 3, 3.15, 3.26, 3.43);

          const press =
            pulse(t, 2.35, 2.46, 2.52, 2.62)
            + pulse(t, 3.14, 3.19, 3.22, 3.27);

          const lift = 4 * pass * (1 - pass);

          tape.visible = feed > 0;

          tape.position = [
            -1.14 + 2.28 * pass,
            1.21 + 1.06 * (1 - feed),
            .74 + .23 * lift - .07 * press
          ];

          tape.rotation = [0, 0, -.07 * lift];
          tape.opacity = 1 - .68 * press;

          paper.scale = [1, feed, 1];

          const rows = t < 2.49
            ? heart
            : t < 3.205 ? encrypted : restored;

          const roll = rolls[reset < .5 ? 0 : 1];

          for (const { pixel, bit, r, mask, y } of cells) {
            pixel.color = rows[r] & mask ? '#ed5361' : cream;
            bit.color = roll[r] & mask ? '#fff6cb' : ink;

            // Reveal each printed row as it clears the slot.
            // The squares retain their original dimensions throughout.

            bit.position[1] = y + 1.06 * (1 - feed);
            bit.visible = bit.position[1] + .104 <= 1.06 * feed;
          }
        }
      };
    }
  });
})();
