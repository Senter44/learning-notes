(() => {
  'use strict';

  window.Scene3D.define({
    id: '13',

    camera: {
      yaw: -.065,
      pitch: .215,
      yawRange: [-.35, .35],
      pitchRange: [.09, .42]
    },

    bounds: [
      [-3.25, 0, -.83, 3.25, .63, 1.01],
      [-3.01, .57, -.49, 3.01, 2.79, .93],
      [-3.03, 2.74, -.33, 3.03, 4.05, .42],
      [-.9, 2.37, -.84, .9, 4.32, .74]
    ],

    steps: [
      {
        ms: 1850,
        caption: 'One letter uses RSA. The other uses a shared secret key.',
        alt: 'Two locks snap shut. A pair of different keys hangs above the amber lock. The teal keys match.'
      },
      {
        ms: 2450,
        caption: 'A powerful enough quantum computer could break RSA using Shor’s algorithm.',
        alt: 'A translucent machine with a question mark appears. The amber lock springs open. The teal lock holds.'
      },
      {
        ms: 2950,
        caption: 'Grover’s algorithm could speed up guessing. Longer secret keys can offset that advantage.',
        alt: 'The teal lock stays shut as its gauge dips. A longer pair of matching keys restores the gauge.'
      },
      {
        ms: 5600,
        caption: 'Someone could save an encrypted copy today and read it years later.',
        alt: 'Back in the present, a locked copy goes onto the shelf. Time passes. A possible future machine appears and the copy opens.'
      }
    ],

    build({
      root, props, at, group, box, cylinder, sphere, torus, lathe,
      shadow, mesh, series, mix, ease, pulse, lerp, PI, TAU
    }) {
      const { brass, cream, rod, steel } = props;

      const wood = '#ac6239';
      const rim = '#75412e';
      const ink = '#302c48';

      const amber = mix('--public', '#f3ad36', .53);
      const teal = mix('--secret', '#15998d', .32);

      function scale(node, s) {
        node.visible = s > 0;
        node.scale = [s, s, s];
      }

      function face(parent, x, y, z, r, h, color, layer) {
        const d = at(
          cylinder(parent, r, h, color, 36),
          x, y, z
        );

        d.rotation[0] = PI / 2;
        d.layer = layer;

        return d;
      }

      // The same wooden shelf supports the comparison and the archive.

      const shelf = group(root, { layer: -8 });

      shadow(root, 0, .16, 4.21, 1.42, .36);

      at(box(shelf, 6.46, .41, 1.72, wood, .15),
        0, .32, .08);

      at(box(shelf, 6.49, .112, 1.78, '#edb474', .09),
        0, .564, .08).layer = 1;

      for (const x of [-2.69, 2.69]) {
        at(box(shelf, .56, .2, 1.27, rim, .08),
          x, .106, .07);
      }

      // The gauges illustrate a qualitative change in protection.
      // Their divisions do not represent bits, timings or attack costs.

      function gauge(x) {
        const base = at(
          group(shelf, { layer: 2 }),
          x, .311, .947
        );

        box(base, 2.36, .328, .07, rim, .03);

        const bars = series(6, i => {
          const bar = at(
            box(base, .304, .187, .054, rim, .026),
            (i - 2.5) * .363, 0, .059
          );

          bar.layer = 1;

          return bar;
        });

        return (amount, color) => {
          bars.forEach((bar, i) => {
            const level = ease(amount * 6 - i);

            bar.color = mix('#4e3440', color, level);
            bar.scale = [1, .24 + .76 * level, 1];
          });
        };
      }

      const leftGauge = gauge(-1.55);
      const rightGauge = gauge(1.55);

      // The saved amber envelope is a copy of the first letter,
      // including its original protection.

      function letter(color, layer) {
        const holder = group(root, { layer });

        const envelope = at(
          props.envelope(holder),
          0, 1.88, -.22
        );

        envelope.scale = [1.136, 1.136, 1.136];

        const lock = at(
          props.padlock(holder, color),
          0, 1.071, .49
        );

        lock.layer = 6;

        return { holder, envelope, lock };
      }

      const rsa = letter(amber, 0);
      const shared = letter(teal, 0);
      const copy = letter(amber, 12);

      at(rsa.holder, -1.55, 0, 0);
      at(shared.holder, 1.55, 0, 0);

      // A longer shaft keeps the bow and teeth recognisable.
      // The longer key has fresh cuts of its own.

      function makeKey(parent, teeth, color) {
        if (teeth.length <= 3) {
          return props.key(parent, teeth, color);
        }

        const key = group(parent);

        at(torus(key, .23, .075, color),
          -.83, 0, 0).rotation[0] = PI / 2;

        at(box(key, 1.66, .14, .14, color, .05),
          .24, 0, 0);

        teeth.forEach((h, i) => {
          at(box(key, .119, h + .049, .13, color, .026),
            .99 - .199 * i, -h / 2, 0);
        });

        return key;
      }

      // The RSA keys have different roles and visibly different cuts.
      // The two copies of each symmetric key have identical cuts.

      function keys(x, a, b, first, width) {
        const pair = at(
          group(root, { layer: 4 }),
          x, 3.37, -.12
        );

        for (const i of [0, 1]) {
          const k = at(
            makeKey(pair, i ? b : a, i ? teal : first),
            0, i ? -.318 : .318, 0
          );

          k.scale = [width, .94, .94];
          k.rotation[2] = .07;
        }

        return pair;
      }

      const short = [.24, .1, .18];
      const long = [.12, .25, .13, .19, .085];

      const pair = keys(
        -1.72,
        [.11, .24, .1],
        [.25, .085, .2],
        amber,
        1.13
      );

      const small = keys(1.75, short, short, teal, 1.09);
      const large = keys(1.94, long, long, teal, 1.01);

      // An analogue clock distinguishes the present from the imagined
      // future without suggesting a particular arrival date.

      const clock = group(root, { layer: 24 });

      face(clock, 0, 0, 0, .742, .19, rim, 0);
      face(clock, 0, 0, .107, .686, .062, brass, 1);
      face(clock, 0, 0, .151, .594, .047, cream, 2);

      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12;

        const tick = at(
          box(clock, .046, i % 3 ? .071 : .135, .026, rim),
          -.505 * Math.sin(a),
          .505 * Math.cos(a),
          .184
        );

        tick.rotation[2] = a;
        tick.layer = 3;
      }

      const minute = group(clock, { layer: 4 });
      const hour = group(clock, { layer: 4 });

      rod(clock === minute ? clock : minute,
        [0, 0, .21], [0, .431, .21], .033, '--attack');

      rod(hour,
        [0, 0, .22], [0, .311, .22], .049, ink);

      face(clock, 0, 0, .26, .077, .045, brass, 5);

      // A translucent suspended cryostat remains explicitly hypothetical.
      // The question mark is built from geometry and stays with it.

      const future = at(
        group(root, { layer: 28 }),
        0, 3.37, -.12
      );

      const glass = lathe(future, [
        [.38, -.86],
        [.69, -.57],
        [.75, .7]
      ], '--math', 32, false);

      glass.opacity = .23;
      glass.twoSided = true;

      for (const [y, r] of [
        [.73, .82],
        [.33, .65],
        [-.12, .54],
        [-.56, .41]
      ]) {
        at(cylinder(future, r, .112, brass, 28),
          0, y, 0).layer = 1;

        at(torus(future, r, .037, '--math', 28, 6),
          0, y + .05, 0).layer = 2;
      }

      for (const s of [-1, 1]) {
        rod(future,
          [s * .62, .73, 0],
          [s * .33, -.6, 0],
          .054, steel
        ).layer = 3;

        rod(future,
          [s * .38, .73, 0],
          [s * .18, -.64, 0],
          .038, brass
        ).layer = 3;
      }

      at(cylinder(future, .23, .24, '--math'),
        0, -.716, 0).layer = 3;

      face(future, 0, .06, .63, .443, .069, ink, 5);

      const hook = [
        [-.176, .219],
        [-.134, .323],
        [.011, .367],
        [.145, .318],
        [.172, .207],
        [.114, .105],
        [0, .03],
        [0, -.044]
      ];

      hook.forEach(([x, y], i) => {
        if (i) {
          rod(future,
            [...hook[i - 1], .7],
            [x, y, .7],
            .048, cream
          ).layer = 6;
        }

        at(sphere(future, .048, cream, 8),
          x, y, .7).layer = 6;
      });

      face(future, 0, -.202, .7, .063, .04, cream, 6);

      // An opening version of the envelope matches the shared prop.
      // Its hinged flap exposes the saved letter in the final step.

      const opened = at(
        group(copy.holder),
        0, 1.88, -.22
      );

      opened.scale = [1.136, 1.136, 1.136];

      box(opened, 2.42, 1.43, .13, cream, .062);

      for (const s of [-1, 1]) {
        rod(opened,
          [s * 1.14, -.63, .082],
          [s * .37, .08, .082],
          .017, '#d69c62'
        ).layer = 1;
      }

      const flap = at(group(opened), 0, .63, .082);

      const fold = mesh(flap, [
        [-1.14, 0, 0],
        [1.14, 0, 0],
        [0, -.75, 0]
      ], [[0, 1, 2]], '#ffe4b1');

      fold.twoSided = true;

      for (const x of [-1.14, 1.14]) {
        rod(flap,
          [x, 0, 0],
          [0, -.75, 0],
          .021, '#c68850'
        ).layer = 1;
      }

      face(flap, 0, -.75, .03, .17, .067, '--proof', 2);

      // A recognisable private drawing emerges only from the saved copy.

      const note = at(
        group(copy.holder, { layer: -1 }),
        0, 1.89, -.39
      );

      const paper = box(note, 1.72, .087, 1.35, '#fff9e8', .109);
      paper.rotation[0] = PI / 2;

      const heart = mesh(note, [
        [0, -.372, .062],
        [-.45, .067, .062],
        [-.44, .262, .062],
        [-.26, .397, .062],
        [-.1, .35, .062],
        [0, .223, .062],
        [.1, .35, .062],
        [.26, .397, .062],
        [.44, .262, .062],
        [.45, .067, .062]
      ], [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]], '#db4c59');

      heart.twoSided = true;
      heart.layer = 1;

      return {
        pose(step, p) {
          const t = step + p;

          const snap = ease(t, .32, .78);

          const rewind = ease(t, 3, 3.18);
          const drawn = ease(t, 3.2, 3.44);
          const wait = ease(t, 3.44, 3.7);

          const later = ease(t, 3.66, 3.77);
          const unlock = ease(t, 3.76, 3.84);
          const reveal = ease(t, 3.834, 3.935);
          const lift = ease(t, 3.89, 4);

          // The possible future appears twice. The second appearance
          // comes after the saved copy has waited on the shelf.

          const appear =
            pulse(t, 1, 1.34, 3, 3.16)
            + later;

          scale(future, appear);

          future.opacity = .76 * appear;

          future.position = [
            0,
            3.37 + .18 * (1 - appear),
            -.12
          ];

          const now =
            1 - ease(t, 1, 1.19)
            + ease(t, 3.1, 3.21);

          scale(clock, now);

          clock.position = [
            -1.55 * drawn,
            3.41,
            -.13
          ];

          const time =
            .14 * ease(t, 0, 1)
            - .14 * rewind
            + 3 * wait;

          minute.rotation = [0, 0, -.29 - TAU * time];
          hour.rotation = [0, 0, 1.24 - TAU * time / 12];

          // Step 1 closes both locks.
          // Step 2 illustrates the different consequence for RSA.

          const spring = pulse(t, 1.43, 1.62, 3, 3.16);
          const bounce = pulse(t, 1.51, 1.63, 1.65, 1.81);
          const slip = pulse(t, 1.64, 1.94, 3, 3.16);

          rsa.lock.open(1 - snap + spring);

          rsa.lock.position = [
            -.77 * slip,
            1.071 + .19 * bounce + .088 * slip,
            .49
          ];

          rsa.lock.rotation = [0, 0, -.32 * slip];

          leftGauge(snap * (1 - spring), amber);

          // Step 3. The symmetric lock stays closed throughout.
          // A longer, freshly chosen secret compensates for the
          // potential advantage of generic quantum key search.

          const weak = ease(t, 2.06, 2.37);
          const replace = ease(t, 2.45, 2.81);
          const restore = ease(t, 2.72, 2.98);

          const shake = pulse(t, 2.02, 2.16, 2.35, 2.52);

          shared.lock.open(1 - snap);

          shared.lock.rotation = [
            0,
            0,
            .105 * shake * Math.sin(12 * PI * t)
          ];

          const strength = 1 - .61 * (weak - restore);
          const leave = ease(t, 3, 3.17);

          shared.holder.opacity = 1 - leave;
          shared.holder.visible = leave < 1;

          const show = ease(t, 0, .37) * (1 - leave);

          scale(pair, show);
          scale(small, show * (1 - replace));
          scale(large, show * replace);

          rightGauge(
            snap * strength * (1 - leave)
              + drawn * (1 - unlock),
            drawn > 0 ? amber : teal
          );

          // Step 4. Return to the present before making a second copy.
          // The original remains on the left. Only the saved ciphertext
          // travels to the archive on the right.

          const arch = 4 * drawn * (1 - drawn);

          copy.holder.visible = t > 3.2;
          copy.holder.opacity = ease(t, 3.2, 3.29);

          copy.holder.position = [
            lerp(-1.55, 1.55, drawn),
            .32 * arch,
            .48 * arch
          ];

          // Time passes before the hypothetical machine can open it.

          copy.lock.open(unlock);

          copy.lock.position = [
            .84 * reveal,
            1.071 + .132 * reveal,
            .49
          ];

          copy.lock.rotation = [0, 0, .51 * reveal];

          copy.envelope.visible = reveal === 0;
          opened.visible = reveal > 0;

          flap.rotation = [-PI * reveal, 0, 0];
          flap.layer = reveal > .52 ? -5 : 2;

          note.visible = lift > 0;

          note.position = [
            0,
            1.89 + 1.38 * lift,
            -.39
          ];

          note.rotation = [0, 0, -.095 * lift];
        }
      };
    }
  });
})();
