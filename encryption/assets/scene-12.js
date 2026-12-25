(() => {
  'use strict';

  window.Scene3D.define({
    id: '12',

    camera: {
      yaw: -.075,
      pitch: .29,
      yawRange: [-.39, .39],
      pitchRange: [.14, .52]
    },

    bounds: [
      [-3.91, 0, -1.28, -1.26, .34, 1.52],
      [-3.89, .21, -1.32, -1.29, 3.56, -.46],
      [1.41, 0, -1.33, 3.8, 3.93, .36],
      [-3.1, .16, -.12, 3.1, 2.01, 1.76],
      [-1.36, 1.82, -.67, 1.46, 3.88, .54]
    ],

    steps: [
      {
        ms: 2600,
        caption: 'They exchange public values and make matching keys to protect the handshake.',
        alt: 'Orange and green pass in opposite directions. Teal keys appear locally and the tube gains teal rims.'
      },
      {
        ms: 2750,
        caption: 'Your browser checks the server’s certificate and its signature on the handshake.',
        alt: 'The server presents its tower badge and a signed record of the exchange. The browser checks both.'
      },
      {
        ms: 2650,
        caption: 'Both sides check that they saw the same handshake.',
        alt: 'Two rows of coloured marks agree. Each end confirms the exchange before the parcel gates retract.'
      },
      {
        ms: 2950,
        caption: 'The server checks the seal before showing the private message.',
        alt: 'A sealed parcel crosses the protected tube. A tick appears before the lid opens and a letter rises.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, sphere, torus, lathe,
      shadow, mix, ease, pulse, lerp, PI
    }) {
      const { rod, cream, brass, steel } = props;

      const navy = '#343550';
      const shell = '#71899f';

      // The public mixtures and shared colour come from chapter 10.

      const orange = '#f48233';
      const green = '#75af48';
      const teal = mix('--secret', '#21b8a6', .43);

      const record = [orange, green, '--proof', brass];

      function panel(parent, x, y, z, w, h, d, color, layer, r = .1) {
        const part = at(
          box(parent, w, d, h, color, r),
          x, y, z
        );

        part.rotation[0] = PI / 2;
        part.layer = layer;

        return part;
      }

      function dot(parent, x, y, z, r, color, layer) {
        const d = at(
          cylinder(parent, r, .044, color, 20),
          x, y, z
        );

        d.rotation[0] = PI / 2;
        d.layer = layer;

        return d;
      }

      // Repeat the server's distinctive emblem on its certificate.

      function tower(parent, x, y, z, size) {
        const icon = at(
          group(parent, { layer: 4 }),
          x, y, z
        );

        icon.scale = [size, size, size];

        panel(icon, 0, 0, 0, .79, .86, .065, '--proof', 0);

        for (const i of [-1, 1]) {
          for (const j of [-1, 1]) {
            panel(icon,
              i * .17, j * .16, .05,
              .17, .15, .03, cream, 1, .02
            );
          }
        }

        at(box(icon, 1.02, .13, .14, brass, .05),
          0, .45, 0).layer = 2;
      }

      // Laptop with a recessed keyboard, trackpad and browser window.

      const laptop = at(group(root), -2.58, 0, 0);

      shadow(laptop, 0, .18, 1.89, 1.85, .38);

      at(box(laptop, 2.63, .22, 2.41, shell, .19),
        0, .16, .29);

      at(box(laptop, 2.49, .069, 2.3, steel, .14),
        0, .281, .29).layer = 1;

      for (let i = 0; i < 3; i++) {
        for (let j = -3; j <= 3; j++) {
          at(box(laptop, .26, .048, .19, navy, .04),
            j * .31, .333, -.23 + i * .26).layer = 2;
        }
      }

      at(box(laptop, .87, .025, .48, shell, .07),
        0, .323, .92).layer = 2;

      const screen = at(group(laptop), 0, .28, -.72);
      screen.rotation[0] = -.125;

      panel(screen, 0, 1.58, 0,
        2.56, 3.18, .2, navy, 0, .2);

      panel(screen, 0, 1.58, .106,
        2.31, 2.9, .045, '#c4e6ec', 1, .13);

      panel(screen, 0, 2.79, .145,
        2.28, .44, .04, cream, 2);

      [orange, brass, green].forEach((c, i) => {
        dot(screen, -.91 + .2 * i, 2.8, .18, .064, c, 3);
      });

      panel(screen, .36, 2.79, .175,
        1.24, .14, .035, '#99b4c8', 3);

      const globe = at(
        group(screen, { layer: 3 }),
        0, 1.86, .19
      );

      for (const w of [1, .45]) {
        const ring = torus(globe, .51, .045, navy, 28, 6);

        ring.rotation[0] = PI / 2;
        ring.scale = [w, 1, 1];
      }

      rod(globe, [-.5, 0, 0], [.5, 0, 0], .04, navy);

      // The server combines a hotel-like facade with three server racks.

      const server = at(group(root), 2.6, 0, -.49);

      shadow(server, 0, 0, 1.76, 1.49, .38);

      at(box(server, 2.17, 3.66, 1.45, '#c47a46', .19),
        0, 1.9, 0);

      for (const y of [.17, 3.74]) {
        at(box(server, 2.38, .26, 1.63, '#804935', .12),
          0, y, 0).layer = 1;
      }

      at(box(server, 2.29, .091, 1.56, brass, .045),
        0, 3.57, 0).layer = 2;

      panel(server, 0, 2.96, .754,
        1.91, 1.04, .086, cream, 2);

      tower(server, 0, 2.94, .828, .82);

      for (const y of [.69, 1.37, 2.05]) {
        panel(server, 0, y, .761,
          1.91, .54, .1, navy, 2);

        for (let i = 0; i < 3; i++) {
          panel(server, -.68 + .19 * i, y, .83,
            .078, .26, .04, steel, 3);
        }

        dot(server, .65, y, .84, .088, '#7cd9a1', 3);
      }

      // An open-ended glass tube connects the two stations.
      // Its rims show when handshake protection becomes available.

      const tube = at(
        group(root, { layer: 8 }),
        0, 1.08, .87
      );

      const glass = lathe(tube, [
        [.81, -2.53],
        [.81, 2.53]
      ], '#7fc3dc', 40, false);

      glass.rotation[2] = PI / 2;
      glass.opacity = .21;
      glass.twoSided = true;

      const shine = rod(
        tube,
        [-2.47, .58, .56],
        [2.47, .58, .56],
        .028,
        '#fffbee'
      );

      shine.opacity = .65;
      shine.layer = 1;

      const ends = [-1, 1].map((s, i) => {
        const rim = at(
          torus(tube, .81, .092, brass, 32),
          s * 2.49, 0, 0
        );

        rim.rotation[2] = PI / 2;
        rim.layer = 2;

        // Only public contributions travel between the endpoints.

        const bead = group(tube, { layer: 3 });

        sphere(bead, .298, i ? green : orange, 20);

        at(sphere(bead, .074, cream, 10),
          -.106, .132, .241).bias = .14;

        // Each endpoint derives its own matching key material.
        // A single key icon represents the local set of traffic keys.

        const key = at(
          props.key(root, [.23, .11, .18], teal),
          s * 2.57, 2.13, .56
        );

        key.layer = 6;

        // These gates represent permission to release application data.

        const gate = at(
          group(tube, { layer: 5 }),
          s * 1.54, 0, 0
        );

        at(box(gate, .17, 1.49, .16, brass, .06),
          0, 0, .09);

        for (const y of [-.72, .72]) {
          at(sphere(gate, .13, navy, 10),
            0, y, .09);
        }

        // Each station has its own record of the handshake.

        const row = group(root, { layer: 18 });

        panel(row, 0, 0, 0,
          2.33, .61, .13, navy, 0, .16);

        record.forEach((c, j) => {
          dot(row, -.83 + .412 * j, 0, .091, .134, c, 1);
        });

        const tick = at(
          props.verdict(row, true),
          .862, 0, .139
        );

        tick.layer = 3;

        dot(row, .862, 0, .09, .239, cream, 2);

        return { s, i, rim, bead, key, gate, row, tick };
      });

      // Enlarged view of the protected server handshake.
      // The certificate identifies the server. Its private signing
      // key stays at the server and never becomes the traffic key.

      const badge = group(root, { layer: 20 });

      panel(badge, 0, 0, 0,
        2.02, 1.85, .16, brass, 0, .19);

      panel(badge, 0, 0, .09,
        1.86, 1.69, .059, cream, 1, .14);

      tower(badge, -.42, .32, .15, .78);

      for (const y of [.51, .3]) {
        panel(badge, .43, y, .14,
          .62, .08, .029, '#ad7956', 2);
      }

      record.slice(0, 2).forEach((c, i) => {
        dot(badge, -.65 + .36 * i, -.46, .147, .137, c, 2);
      });

      // The seal accompanies the record of the exchange.

      const seal = at(
        props.seal(badge),
        .33, -.39, .185
      );

      seal.rotation[0] = PI / 2;
      seal.scale = [.66, .66, .66];
      seal.layer = 4;

      // Separate checks for the certificate and handshake signature.

      const checks = [.33, -.45].map(y => {
        const v = at(
          group(badge, { layer: 9 }),
          -1.095, y, .26
        );

        dot(v, 0, 0, 0, .475, cream, 0);
        props.verdict(v, true).layer = 1;

        return v;
      });

      // A miniature version of the authenticated parcel from chapter 7.

      const parcel = group(root, { layer: 26 });
      const chest = props.chest(parcel);

      const wax = at(
        props.seal(chest),
        0, .92, 1.55
      );

      wax.rotation[0] = PI / 2;
      wax.layer = 8;

      const mail = props.envelope(parcel);

      const accepted = at(
        group(root, { layer: 40 }),
        1.03, 2.18, 1.04
      );

      dot(accepted, 0, 0, 0, .51, cream, 0);
      props.verdict(accepted, true).layer = 1;

      return {
        pose(step, p) {
          const t = step + p;

          const exchange = ease(t, .08, .72);
          const protectedFlight = ease(t, .72, .97);

          const confirm = pulse(t, 2.12, 2.36, 3, 3.18);
          const clear = ease(t, 2.81, 3);
          const delivery = ease(t, 3.47, 3.76);

          globe.opacity = 1 - protectedFlight;

          for (const { s, i, rim, bead, key, gate, row, tick } of ends) {
            // Step 1. The two public contributions pass on separate paths.

            bead.position = [
              s * 2.45 * (1 - 2 * exchange),
              -.35 * s,
              0
            ];

            bead.opacity = 1 - ease(t, .68, .78);
            bead.visible = bead.opacity > 0;

            rim.color = mix(brass, teal, protectedFlight);

            // Step 3. Each endpoint verifies the other's Finished message.
            // The browser checks first, followed by the server.

            const turn = ease(
              t,
              2.38 + .18 * i,
              2.59 + .18 * i
            );

            const k =
              protectedFlight
              * (1 - .19 * clear)
              * (1 - .12 * i);

            key.opacity = i ? 1 - delivery : 1;
            key.visible = k > 0 && key.opacity > 0;

            key.scale = [k, k, k];

            key.position = [
              s * 2.57,
              i ? 2.11 : 2.29,
              i ? .57 : -.35
            ];

            key.rotation = [
              PI * 2 * turn,
              0,
              .13 * s * (1 - turn) + .44 * Math.sin(PI * turn)
            ];

            // The public shares pass before these application gates close.
            // Both confirmations finish before the parcel enters.

            const shut = protectedFlight - clear;

            gate.visible = shut > 0;
            gate.scale = [1, shut, 1];

            gate.position = [
              s * 1.54,
              -.75 * (1 - shut),
              0
            ];

            row.visible = confirm > 0;
            row.opacity = confirm;

            row.position = [
              s * 1.1 * (1 - confirm),
              2.89 + s * .371,
              .06
            ];

            const v = .46 * ease(turn, .61, 1);

            tick.scale = [v, v, v];
          }

          // Step 2. Present the server identity and its signed handshake.
          // The protected rims remain visible throughout these checks.

          const present = ease(t, 1.02, 1.48);
          const size = present - ease(t, 2, 2.18);

          badge.visible = size > 0;
          badge.scale = [size, size, size];

          badge.position = [
            1.97 * (1 - present) - .74 * ease(t, 2, 2.18),
            2.82,
            .06
          ];

          badge.rotation = [
            0,
            .57 * (1 - present),
            -.12 * (1 - present)
          ];

          checks.forEach((v, i) => {
            const a = .61 * ease(
              t,
              1.5 + .22 * i,
              1.68 + .22 * i
            );

            v.scale = [a, a, a];
          });

          // Step 4. Send one authenticated application record from the
          // browser to the server after the complete handshake.

          const travel = ease(t, 3.16, 3.61);
          const scale = .354 * ease(t, 3, 3.15);

          parcel.visible = scale > 0;
          parcel.scale = [scale, scale, scale];

          parcel.position = [
            lerp(-2.21, 2.29, travel),
            .726,
            .87
          ];

          // Verification precedes release of the plaintext.

          const verified = ease(t, 3.61, 3.71);

          accepted.visible = verified > 0;
          accepted.scale = [verified, verified, verified];

          const open = ease(t, 3.73, 3.9);

          chest.open(open);
          chest.lid.layer = open > .44 ? -3 : 4;

          const rise = ease(t, 3.84, 4);

          mail.visible = open > .26;

          mail.position = [
            0,
            1.31 + 4.86 * rise,
            .29 + .85 * rise
          ];

          mail.rotation = [
            -1.27 + 1.09 * rise,
            0,
            0
          ];

          mail.scale = [
            1 + .44 * rise,
            1 + .44 * rise,
            1
          ];

          mail.layer = rise > .23 ? 12 : -1;
        }
      };
    }
  });
})();
