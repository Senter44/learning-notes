(() => {
  'use strict';

  window.Scene3D.define({
    id: '16',

    camera: {
      yaw: -.09,
      pitch: .34,
      yawRange: [-.48, .48],
      pitchRange: [.21, .68]
    },

    bounds: [
      [-3.24, 0, -1, -.19, 1.98, 1.18],
      [-4.19, 2.01, -.45, .77, 3.51, .53],
      [-2.76, 1.9, -.74, -.67, 4.35, .83],
      [-.05, 0, -1.31, 3.69, 1.62, 1.19],
      [-.05, 1.22, -1.52, 3.69, 3.63, -.22],
      [.32, 1, -.43, 3.25, 3.72, .74],
      [-2.89, .12, 1.1, 2.96, 2.24, 1.89]
    ],

    steps: [
      {
        ms: 1750,
        caption: 'A classical method and a post-quantum method each produce a secret.',
        alt: 'Two differently cut keys approach opposite sides of one press. A single lock guards the chest.'
      },
      {
        ms: 2550,
        caption: 'The press uses both secrets to make a new key.',
        alt: 'Both keys slide inside. The wheel turns and the press stamps out a key with a different shape.'
      },
      {
        ms: 2500,
        caption: 'The new key protects the conversation.',
        alt: 'Only the newly made key goes to the padlock. The lid lifts and a letter rises.'
      },
      {
        ms: 3100,
        caption: 'With a sound design, exposing one secret need not reveal the new key.',
        alt: 'The chest closes again. An eye sees one input. Protection depends on secure mixing, authentication and the other secret staying safe.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, sphere, torus,
      ease, pulse, mix, shadow, PI, TAU
    }) {
      const { cream, brass, rod, steel } = props;

      const wood = '#975332';
      const dark = '#342c43';
      const indigo = mix('--proof', '#514a99', .68);
      const sea = mix('--secret', '#00877f', .62);
      const blue = '#3982b9';
      const green = mix('--secret', '#27c4a0', .74);

      // A single press represents a protocol-defined key derivation.
      // Both input secrets and the intended context contribute to it.

      const x = -1.71;
      const press = at(group(root), x, 0, 0);

      shadow(press, 0, .07, 2.04, 1.56, .34);

      at(box(press, 3.02, .31, 2.02, wood, .22),
        0, .18, .04).layer = -3;

      at(box(press, 2.88, .14, 1.94, brass, .17),
        0, .36, .04).layer = -2;

      at(box(press, 2.71, 1.43, 1.67, indigo, .24),
        0, 1.044, 0);

      at(box(press, 2.89, .18, 1.81, cream, .14),
        0, 1.72, 0).layer = 1;

      // A dark outlet makes the finished key easy to recognise.

      const mouth = at(
        group(press, { layer: 2 }),
        0, .996, .849
      );

      box(mouth, 2.37, 1.005, .105, brass, .051);

      at(box(mouth, 2.2, .86, .08, dark, .04),
        0, 0, .071).layer = 1;

      at(box(mouth, 2.39, .13, .63, wood, .06),
        0, -.451, .065).layer = 2;

      // Twin steel guide posts support the stamping mechanism.

      for (const s of [-1, 1]) {
        at(cylinder(press, .137, 1.79, steel),
          s * .79, 2.57, -.39);

        for (const y of [1.92, 3.22]) {
          at(cylinder(press, .206, .21, brass),
            s * .79, y, -.39).bias = .13;
        }
      }

      const ram = group(press, { layer: 4 });

      at(cylinder(ram, .308, 1.38, steel),
        0, 3.15, 0);

      at(box(ram, 1.42, .79, 1.19, indigo, .17),
        0, 2.5, 0).layer = 1;

      at(box(ram, 1.58, .17, 1.27, brass, .08),
        0, 2.093, 0).layer = 2;

      // The envelope plate stands for the intended use of this key.

      const plate = at(
        props.envelope(ram),
        0, 2.53, .625
      );

      plate.scale = [.405, .405, .405];
      plate.layer = 3;

      at(box(press, 2.09, .28, 1.13, wood, .137),
        0, 3.39, -.22).layer = 8;

      // A six-spoke brass flywheel with a red turning handle.

      const wheel = at(
        group(press, { layer: 9 }),
        0, 3.63, .477
      );

      const rim = torus(wheel, .566, .097, brass, 32, 8);

      rim.rotation[0] = PI / 2;

      for (let i = 0; i < 3; i++) {
        const a = i * PI / 3;
        const dx = .546 * Math.cos(a);
        const dy = .546 * Math.sin(a);

        rod(wheel,
          [-dx, -dy, 0],
          [dx, dy, 0],
          .064, brass);
      }

      rod(wheel,
        [0, 0, -.2],
        [0, 0, .129],
        .155, dark).layer = 1;

      at(sphere(wheel, .133, '#db6040'),
        .566, 0, .144).layer = 2;

      // Different teeth and a distinctive collar identify the inputs.
      // The finished key has an independent cut and a double-ring bow.

      const inputs = [
        props.key(press, [.29, .09, .2], sea),
        props.key(press, [.115, .33, .09, .27], blue)
      ];

      const collar = at(
        box(inputs[1], .098, .305, .186, brass, .035),
        -.077, 0, 0
      );

      collar.layer = 1;

      const result = props.key(
        root, [.12, .23, .33, .08], green
      );

      result.layer = 22;

      const inset = at(
        torus(result, .13, .034, brass, 20, 6),
        -.46, 0, 0
      );

      inset.rotation[0] = PI / 2;

      // One chest and one lock represent the protected conversation.

      const chest = at(
        props.chest(root),
        1.82, 0, 0
      );

      chest.scale = [.77, .77, .77];

      const lock = props.padlock(root, sea);

      lock.scale = [.825, .825, .825];
      lock.layer = 16;

      const letter = props.envelope(root);

      // The eye sees a single exposed input, never the derived key.
      // The closed chest illustrates a conditional security goal.

      const eye = group(root, { layer: 25 });

      for (const sign of [-1, 1]) {
        const points = [];

        for (let i = 0; i <= 12; i++) {
          const a = i * PI / 12;

          points.push([
            .524 * Math.cos(a),
            sign * .286 * Math.sin(a),
            0
          ]);

          if (i) {
            rod(eye, points[i - 1], points[i],
              .047, '--attack', 9);
          }
        }
      }

      const white = sphere(eye, .26, cream);

      white.scale = [1.71, 1, .29];
      white.layer = -1;

      at(sphere(eye, .174, '--attack'),
        0, 0, .075).layer = 1;

      at(sphere(eye, .082, dark),
        0, 0, .217).layer = 2;

      at(sphere(eye, .035, cream, 9),
        -.052, .06, .27).layer = 3;

      return {
        pose(step, p) {
          const t = step + p;

          const approach = ease(t, .05, .94);
          const feed = ease(t, 1.03, 1.43);
          const stamp = pulse(t, 1.44, 1.62, 1.71, 1.95);
          const expose = ease(t, 3.47, 3.87);

          // Step 1. Two separate secrets approach the press.
          // Step 2. Both disappear behind the enclosed stamping head.
          // Step 4. The blue input becomes visible outside the press.

          inputs.forEach((key, i) => {
            const s = i ? 1 : -1;
            const shown = i ? expose : 0;

            const d =
              1.41 * (1 - feed)
              + .22 * (1 - approach);

            const size =
              1.09 * (1 - ease(feed, .55, 1))
              + 1.62 * shown;

            key.visible = size > 0;
            key.layer = shown > 0 ? 21 : 3;

            key.position = [
              s * d + 3.53 * shown,
              2.51 + .32 * (1 - approach) - .045 * shown,
              .05 + .34 * shown
            ];

            key.rotation = [
              -.29,
              i ? PI : 0,
              s * .33 * (1 - approach)
            ];

            key.scale = [size, size, size];
          });

          wheel.rotation[2] = -TAU * ease(t, 1.25, 1.93);

          ram.position = [0, -.195 * stamp, 0];

          // The new key appears only after the press comes down.
          // It travels from the lower outlet to the chest's keyhole.

          const emerge = ease(t, 1.69, 1.99);
          const insert = ease(t, 2.02, 2.36);
          const turn = ease(t, 2.36, 2.51);
          const remove = ease(t, 2.51, 2.7);

          const size = 1.406 * emerge * (1 - remove);

          result.visible = size > 0;
          result.scale = [size, size, size];

          result.position = [
            x + 2.03 * insert - .49 * remove,
            1.104 - .22 * insert + .24 * Math.sin(PI * insert),
            1 + .32 * emerge + .37 * insert
          ];

          result.rotation = [
            -.34 + .34 * insert + PI * .5 * turn,
            0,
            0
          ];

          // Step 3 opens the chest and releases the letter.
          // Step 4 resets the same chest before exposing one input.

          const loose = pulse(t, 2.48, 2.59, 3.32, 3.45);
          const away = pulse(t, 2.58, 2.71, 3.21, 3.33);
          const open = pulse(t, 2.68, 2.91, 3.08, 3.24);
          const lift = pulse(t, 2.79, 3, 3, 3.13);

          lock.open(loose);

          lock.position = [
            1.289 + 1.18 * away,
            .832 - .38 * away,
            1.41
          ];

          lock.rotation[2] = -.22 * away;

          chest.open(open);

          // The raised lid belongs behind the released letter.

          chest.lid.layer = open > .42 ? -3 : 4;

          letter.visible = open > .1;

          letter.position = [
            1.82,
            .94 + 1.38 * lift,
            .07 + .28 * lift
          ];

          letter.rotation[0] = -1.27 + .96 * lift;
          letter.layer = lift > .22 ? 12 : -1;

          // Exposure is shown separately from the earlier success.
          // The remaining input and the combined key stay concealed.

          const watch = ease(t, 3.72, 3.96);

          eye.visible = watch > 0;
          eye.position = [1.82, 3.32, .39];
          eye.rotation[0] = -.31;
          eye.scale = [watch, watch, watch];
        }
      };
    }
  });
})();
