(() => {
  'use strict';

  window.Scene3D.define({
    id: '07',

    camera: {
      yaw: .21,
      pitch: .56,
      yawRange: [-.69, .69],
      pitchRange: [.32, .98]
    },

    bounds: [
      [-2.4, 0, -1.55, 2.4, 2.09, 1.66],
      [-2.4, 1.63, -1.92, 2.4, 4.61, -.39],
      [-2.55, .1, 1.39, .22, 2.22, 2.22],
      [-1.37, 1.5, -.93, 1.37, 3.83, 1.06],
      [-1.15, 2, -.45, 1.75, 4.03, 1.19]
    ],

    steps: [
      {
        ms: 1750,
        caption: 'The lock hides what is inside.',
        alt: 'A lid closes over a letter. A teal padlock snaps shut on the parcel.'
      },
      {
        ms: 1550,
        caption: 'A secret seal protects the parcel and its visible address.',
        alt: 'An indigo wax seal with three sockets overlaps the lid and the address tag.'
      },
      {
        ms: 2850,
        caption: 'The receiver checks the seal before releasing the message.',
        alt: 'The keyed checker fits the seal. A check mark appears, then the letter rises.'
      },
      {
        ms: 3200,
        caption: 'Even a changed address makes the receiver reject the parcel.',
        alt: 'A tower replaces the house. The checker no longer fits. The lock stays closed.'
      }
    ],

    build({ root, props, at, group, ease, pulse }) {
      const chest = props.chest(root);
      const mail = props.envelope(root);

      const lock = props.padlock(root);
      lock.layer = 11;

      const tag = at(
        props.address(chest.lid),
        .96, .411, 1.81
      );

      tag.layer = 3;

      const wax = at(
        props.seal(chest.lid),
        -.29, .516, 1.81
      );

      wax.layer = 6;

      const checker = props.seal(root, true);
      checker.layer = 15;

      const sign = at(
        group(root, { layer: 20 }),
        1.27, 2.94, .57
      );

      const yes = props.verdict(sign, true);
      const no = props.verdict(sign, false);

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1 closes the parcel.
          // Step 3 releases the message only after a successful check.
          // Step 4 starts with the same parcel being closed again.

          const released = pulse(t, 2.66, 2.99, 3, 3.19);

          const open =
            1 - ease(t, .09, .6)
            + pulse(t, 2.53, 2.83, 3.13, 3.34);

          const loose =
            1 - ease(t, .8, .97)
            + pulse(t, 2.41, 2.51, 3.34, 3.41);

          const away =
            1 - ease(t, .57, .8)
            + pulse(t, 2.49, 2.63, 3.27, 3.36);

          chest.open(open);

          // An upright lid sits behind the contents.
          // A closed lid sits above them.

          chest.lid.layer = open > .42 ? -3 : 4;

          mail.visible = open > .09;

          mail.position = [
            0,
            1.34 + 1.37 * released,
            .06 + .29 * released
          ];

          mail.rotation = [-1.28 + .96 * released, 0, 0];
          mail.layer = released > .27 ? 12 : -1;

          lock.position = [
            -.69 - 1.17 * away,
            1.07 - .43 * away,
            1.8 + .08 * away
          ];

          lock.rotation = [0, 0, -.19 * away];
          lock.open(loose);

          // The address is associated data. Its destination remains visible
          // on the closed parcel throughout the authentication example.

          const swap = ease(t, 3.42, 3.59);

          tag.change(swap >= .5);
          tag.visible = open < .64;

          tag.scale = [
            Math.max(.025, Math.abs(1 - 2 * swap)),
            1,
            1
          ];

          // Step 2. Wax forms across the edge of the address tag.

          const formed = ease(t, 1.04, 1.79);
          const bulge = pulse(t, 1.28, 1.58, 1.63, 1.95);

          wax.visible = formed > 0 && open < .64;

          wax.scale = [
            formed + .075 * bulge,
            1 + .67 * bulge,
            formed + .075 * bulge
          ];

          // The three checker teeth align with the original seal.
          // A changed address produces a different expected pattern.

          const match = pulse(t, 2.02, 2.29, 2.34, 2.51);
          const miss = pulse(t, 3.58, 3.79, 3.82, 3.94);
          const bounce = pulse(t, 3.79, 3.86, 3.91, 4);

          checker.visible = (t > 2 && t < 2.54) || t > 3.56;

          checker.opacity =
            pulse(t, 2, 2.09, 2.45, 2.54)
            + ease(t, 3.56, 3.65);

          checker.position = [
            -.29 + .12 * bounce,
            3.29 - .9 * match - .72 * miss - .25 * ease(t, 3.94, 4),
            .38
          ];

          checker.rotation = [
            .24 * bounce,
            swap * .9,
            -.24 * bounce
          ];

          // Shape and colour both communicate the verification result.

          yes.visible = t >= 2.29 && t < 3.08;
          no.visible = t >= 3.79;

          const show =
            pulse(t, 2.29, 2.38, 3, 3.08)
            + ease(t, 3.79, 3.9);

          sign.scale = [show, show, show];
          sign.rotation = [-.4, .13, 0];
        }
      };
    }
  });
})();
