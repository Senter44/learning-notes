(() => {
  'use strict';

  window.Scene3D.define({
    id: '15',

    camera: {
      yaw: -.105,
      pitch: .37,
      yawRange: [-.55, .55],
      pitchRange: [.22, .79]
    },

    bounds: [
      [-3.06, 0, -1, 3.06, .46, 1.26],
      [-2.93, .38, -.89, 2.93, 2.62, .94],
      [-2.57, 1.04, .91, 2.57, 2.45, 1.4],
      [-2.33, 2.52, -.68, 2.33, 3.85, .68],
      [-1.04, 3.1, -.51, 1.04, 4.13, .51],
      [-2.81, .12, 1.17, 2.81, 1.52, 1.5],
      [-2.66, 0, .88, .78, 2.64, 1.99]
    ],

    steps: [
      {
        ms: 1850,
        caption: 'The receiver shares a public key and keeps a private key.',
        alt: 'An amber machine slides to the sender. The receiver keeps the teal winding tool.'
      },
      {
        ms: 2300,
        caption: 'The sender makes a secret key and a sealed capsule.',
        alt: 'The crank spins. A capsule pops out of the top and a teal key slides out below.'
      },
      {
        ms: 2300,
        caption: 'Only the capsule travels to the receiver.',
        alt: 'The capsule crosses to the other socket. The receiver turns the private tool. The first key stays put.'
      },
      {
        ms: 1850,
        caption: 'The receiver makes the same secret key.',
        alt: 'A second key comes out below the receiver’s tool. Both keys turn to show identical teeth.'
      }
    ],

    build({
      root, props, group, at, box, sphere, cylinder, torus, lathe,
      shadow, ease, pulse, mix, PI, TAU
    }) {
      const { brass, cream } = props;

      const dark = '#30283e';
      const wood = '#ac643f';
      const amber = mix('--public', '#ffb238', .72);
      const teal = mix('--secret', '#19a999', .53);
      const blue = mix('--proof', '#6256bf', .62);
      const gap = 1.63;

      function disc(parent, r, depth, color, z) {
        const d = at(
          cylinder(parent, r, depth, color, 32),
          0, 0, z
        );

        d.rotation[0] = PI / 2;

        return d;
      }

      // Each device has a top socket and a separate delivery tray.
      // Neither shared key passes through the capsule.

      function machine(s) {
        const send = s < 0;
        const body = group(root);
        const paint = send ? amber : '#78b8b8';

        shadow(body, 0, .15, 1.97, 1.61, .32);

        at(box(body, 2.82, .29, 2.17, wood, .21),
          0, .17, .14).layer = -3;

        at(box(body, 2.65, .23, 2.02, brass, .2),
          0, .33, .12).layer = -2;

        at(box(body, 2.48, 2.03, 1.74, paint, .27),
          0, 1.35, 0);

        at(box(body, 2.54, .18, 1.8, cream, .2),
          0, 2.31, 0).layer = 1;

        // Recessed key outlet with a projecting ceramic shelf.

        const slot = at(
          group(body, { layer: 2 }),
          0, .868, .88
        );

        box(slot, 2.26, .93, .105, wood, .051);

        at(box(slot, 2.12, .805, .08, dark, .04),
          0, 0, .069).layer = 1;

        at(box(slot, 2.34, .11, .6, cream, .052),
          0, -.45, .09).layer = 2;

        // Brass capsule socket.

        const rim = at(
          group(body, { layer: 3 }),
          0, 2.4, 0
        );

        cylinder(rim, .71, .16, wood, 32);

        at(cylinder(rim, .588, .067, dark, 32),
          0, .09, 0).layer = 1;

        at(torus(rim, .61, .078, brass),
          0, .1, 0).layer = 2;

        // A telescoping button retracts before the socket is used.

        const plunger = at(
          group(body, { layer: 6 }),
          0, 2.52, 0
        );

        lathe(plunger, [0, .16, .38, .6, .79].map(y =>
          [.365, y]
        ), dark);

        for (const y of [.16, .38, .6]) {
          at(torus(plunger, .382, .055, brass, 24, 6),
            0, y, 0);
        }

        lathe(plunger, [
          [.49, .73],
          [.624, .79],
          [.625, .99],
          [.55, 1.085],
          [.39, 1.14]
        ], send ? '#d66a36' : teal, 32).layer = 1;

        lathe(plunger, [
          [.632, .834],
          [.632, .897]
        ], cream, 32, false).layer = 2;

        // Each machine has a different operating mechanism.

        const hub = at(
          group(body, { layer: 4 }),
          0, 1.837, .925
        );

        disc(hub, .572, .13, wood, 0);
        disc(hub, .513, .114, dark, .09).layer = 1;

        const turn = at(
          group(hub, { layer: 2 }),
          0, 0, .19
        );

        if (send) {
          // The amber key identifies the public machine even at rest.

          const badge = props.key(
            turn, [.22, .12, .25], brass
          );

          badge.scale = [1.09, 1.09, 1.09];

          const grip = at(
            sphere(turn, .076, cream),
            -.5, .248, .1
          );

          grip.layer = 1;
        } else {
          // A captive double-loop winding tool stays on the receiver.

          for (const side of [-1, 1]) {
            const bow = at(
              torus(turn, .252, .092, teal, 22, 7),
              side * .296, 0, 0
            );

            bow.rotation[0] = PI / 2;
          }

          disc(turn, .145, .17, brass, .026).layer = 1;
          disc(turn, .071, .058, dark, .13).layer = 2;
        }

        for (const side of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            at(box(body, .22, .054, .06, wood, .025),
              side * .97, 1.68 + i * .16, .883).layer = 2;
          }
        }

        // Two separate objects use precisely the same cut.

        const output = props.key(
          body, [.31, .085, .23, .12], teal
        );

        output.layer = 9;

        return { body, turn, output, plunger };
      }

      const sender = machine(-1);
      const receiver = machine(1);

      at(receiver.body, gap, 0, 0);

      sender.body.layer = 12;

      // A two-tone enamel capsule with a distinctive brass seam.
      // The capsule represents the KEM ciphertext.

      const pod = group(root, { layer: 24 });

      lathe(pod, [
        [.12, -.604],
        [.3, -.54],
        [.414, -.413],
        [.46, -.244],
        [.46, 0]
      ], cream, 32);

      lathe(pod, [
        [.46, 0],
        [.46, .244],
        [.414, .413],
        [.3, .54],
        [.12, .604]
      ], blue, 32);

      torus(pod, .46, .048, brass, 32, 7).bias = .06;

      const seal = at(
        group(pod, { layer: 1 }),
        0, 0, .483
      );

      disc(seal, .154, .05, brass, 0);

      const jewel = at(
        box(seal, .137, .137, .05, blue, .022),
        0, 0, .044
      );

      jewel.rotation[2] = PI / 4;
      jewel.layer = 1;

      const shine = at(
        sphere(pod, .072, cream, 10),
        -.199, .335, .357
      );

      shine.scale = [.69, 1.47, .56];
      shine.layer = 1;

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. The public machine moves into the sender's position.
          // The private winding tool remains with the receiver.

          const give = ease(t, .04, .92);
          const lift = 4 * give * (1 - give);
          const hand = 1 - give;
          const scale = 1 - .315 * hand;

          sender.body.scale = [scale, scale, scale];

          sender.body.position = [
            -gap + 1.19 * hand,
            .82 * hand + .25 * lift,
            .44 * hand
          ];

          sender.body.rotation = [
            0,
            -.28 * hand,
            -.074 * lift
          ];

          // Step 2 operates the public machine.
          // Step 3 operates the private tool after the capsule arrives.

          sender.turn.rotation[2] =
            -TAU * ease(t, 1.04, 1.68);

          receiver.turn.rotation[2] =
            -PI * .73 * ease(t, 2.69, 2.98);

          for (const [device, start] of [
            [sender, 1.04],
            [receiver, 2.03]
          ]) {
            const down = ease(t, start, start + .4);
            const r = 1 - ease(down, .64, 1);

            device.plunger.scale = [r, 1 - down, r];
            device.plunger.visible = down < 1;
          }

          // The capsule emerges from the upper socket.
          // Its entire journey is independent of both key outlets.

          const rise = ease(t, 1.44, 1.81);
          const travel = ease(t, 2.04, 2.68);
          const arc = 4 * travel * (1 - travel);
          const bounce = pulse(t, 1.65, 1.81, 1.81, 1.98);

          pod.visible = rise > 0;
          pod.scale = [rise, rise, rise];

          pod.position = [
            gap * (2 * travel - 1),
            2.515 + .616 * rise + .37 * arc + .154 * bounce,
            0
          ];

          pod.rotation = [
            0,
            0,
            -.39 * arc * (1 - 2 * travel)
          ];

          // Step 4 shows successful decapsulation.
          // The two local keys turn into matching silhouettes.

          const compare = ease(t, 3.47, 3.92);

          for (const [device, s, start] of [
            [sender, -1, 1.59],
            [receiver, 1, 3.03]
          ]) {
            const out = ease(t, start, start + .39);
            const size = out * (1.19 + .19 * compare);
            const key = device.output;

            key.visible = out > 0;

            key.position = [
              0,
              .99 + .033 * compare,
              1.01 + .34 * out
            ];

            key.rotation = [
              -.37,
              0,
              s * .161 * (1 - compare)
            ];

            key.scale = [size, size, size];
          }
        }
      };
    }
  });
})();
