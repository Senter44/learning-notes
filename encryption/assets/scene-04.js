(() => {
  'use strict';

  // FIPS 197, Appendix B, AES-128 rounds one and two.
  // State bytes are stored column by column.
  // The byte at row r and column c has index 4 * c + r.

  const bytes = hex =>
    hex.match(/../g).map(pair => parseInt(pair, 16));

  const first = {
    start: bytes('193de3bea0f4e22b9ac68d2ae9f84808'),
    sub: bytes('d42711aee0bf98f1b8b45de51e415230'),
    shifted: bytes('d4bf5d30e0b452aeb84111f11e2798e5'),
    mixed: bytes('046681e5e0cb199a48f8d37a2806264c'),
    key: bytes('a0fafe1788542cb123a339392a6c7605'),
    result: bytes('a49c7ff2689f352b6b5bea43026a5049')
  };

  const second = {
    start: first.result,
    sub: bytes('49ded28945db96f17f39871a7702533b'),
    shifted: bytes('49db873b453953897f02d2f177de961a'),
    mixed: bytes('584dcaf11b4b5aacdbe7caa81b6bb0e5'),
    key: bytes('f2c295f27a96b9435935807a7359f67f'),
    result: bytes('aa8f5f0361dde3ef82d24ad26832469a')
  };

  window.Scene3D.define({
    id: '04',

    camera: {
      yaw: -.049,
      pitch: 1.19,
      yawRange: [-.72, .72],
      pitchRange: [.61, 1.44]
    },

    bounds: [
      [-2.37, .02, -2.37, 2.37, .64, 2.37],
      [-2.6, 1, -2.31, 2.6, 1.18, 2.31],
      [-2.21, .72, -2.54, 2.21, 1.45, 2.54],
      [-2.21, .64, -2.21, 2.21, 1.9, 2.21],
      [-1.82, .68, -1.87, 1.82, 2.28, 1.87],
      [-1.12, 1.82, -.51, 1.12, 2.13, .51]
    ],

    steps: [
      {
        ms: 2200,
        caption: 'Each tile changes using the same rule.',
        alt: 'A roller flips sixteen patterned byte tiles using the AES substitution table.'
      },
      {
        ms: 2600,
        caption: 'Each row slides left by a different number of places.',
        alt: 'From top to bottom, rows shift zero, one, two and three places. Tiles wrap underneath.'
      },
      {
        ms: 2300,
        caption: 'Each column mixes its four tiles together.',
        alt: 'Four mixers spin separately. Each output byte combines bytes from its own column.'
      },
      {
        ms: 4650,
        caption: 'The key flips selected bits. Round two starts with that result.',
        alt: 'The first key plate lifts. The resulting tiles go through the roller, rows, mixers and a second key plate.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, torus,
      series, PI, TAU, ease, pulse, clamp, lerp
    }) {
      props.tray(root);

      const pos = i => (i - 1.5) * 1.045;

      // These sixteen physical tiles retain their identities through
      // both substitutions and both row movements.

      const tiles = series(16, () => props.tile(root));

      // SubBytes roller.

      const roller = group(root, { layer: 6 });
      const roll = group(roller);

      const drum = cylinder(roll, .32, 4.39, '--math', 32);

      drum.rotation[2] = PI / 2;

      props.rod(
        roller,
        [-2.6, 0, 0],
        [2.6, 0, 0],
        .089,
        props.brass
      );

      for (const x of [-2.17, -1.045, 0, 1.045, 2.17]) {
        const ring = at(
          torus(roll, .317, .036, props.brass, 22, 6),
          x, 0, 0
        );

        ring.rotation[2] = PI / 2;
      }

      for (let i = 0; i < 6; i++) {
        const a = TAU * i / 6;

        const ridge = at(
          box(roll, 4.23, .039, .048, '--math-t'),
          0,
          .316 * Math.cos(a),
          .316 * Math.sin(a)
        );

        ridge.rotation[0] = a;
      }

      // Four independent mixer shafts, one per state column.

      const mixers = series(4, c => {
        const m = at(
          group(root, { layer: 5 }),
          pos(c), 0, 0
        );

        at(cylinder(m, .093, .85, props.steel, 12),
          0, .54, 0);

        at(cylinder(m, .237, .19, '--proof', 18),
          0, .95, 0);

        at(cylinder(m, .145, .13, props.brass, 16),
          0, 1.08, 0);

        const rotor = group(m);

        for (const s of [-1, 1]) {
          const blade = at(
            box(rotor, .69, .1, .13, '--proof', .055),
            0, .12, 0
          );

          blade.rotation[1] = s * PI / 4;

          const edge = at(
            box(rotor, .86, .085, .12, props.brass, .05),
            0, .045, 0
          );

          edge.rotation[1] = s * PI / 4;
        }

        return { m, rotor };
      });

      // AddRoundKey plate. Its sixteen smaller tiles display the current
      // round key in the same orientation as the state.

      const plate = group(root, { layer: 8 });

      box(plate, 4.41, .112, 4.41, '--secret', .15);

      const handle = at(
        props.key(plate, undefined, props.brass),
        0, .37, 0
      );

      handle.rotation[0] = -PI / 2;
      handle.scale = [1.42, 1.42, 1.42];
      handle.layer = 4;

      const keyTiles = series(16, i => {
        const tile = at(
          props.tile(plate, .88),
          pos(i >> 2),
          .14,
          pos(i % 4)
        );

        tile.layer = 1;

        return tile;
      });

      return {
        pose(step, p) {
          const time = step + p;

          // The first three steps retain their original timing.
          // Step four presses the first key, holds its result, then
          // continues through all four operations of round two.
          //
          // Both illustrated rounds include MixColumns.
          // The final AES round omits that operation.

          const next = time >= 3.43;

          const t = next
            ? 3.61 * clamp((time - 3.43) / .54)
            : time <= 3
              ? time
              : 3 + .6 * clamp((time - 3) / .38);

          const {
            start, sub, shifted, mixed, key, result
          } = next ? second : first;

          keyTiles.forEach((tile, i) => {
            tile.setByte(key[i]);
          });

          // SubBytes. Move and rotate the roller over the four rows.

          const pass = ease(t, 0, 1);

          roller.visible = t < 1;

          roller.position = [
            0,
            1.09,
            lerp(-2.18, 2.18, pass)
          ];

          roller.opacity =
            (next ? ease(t, 0, .14) : 1)
            * (1 - ease(t, .87, 1));

          roll.rotation = [pass * 4.36 / .32, 0, 0];

          // AddRoundKey. The plate touches the state and rises again.

          const press = pulse(t, 3, 3.29, 3.36, 3.56);

          plate.visible = t > 3 && t < 3.57;
          plate.position = [0, 1.64 - .935 * press, 0];
          plate.opacity = pulse(t, 3, 3.13, 3.36, 3.57);

          // MixColumns. Each shaft travels along its own column.

          mixers.forEach(({ m, rotor }, c) => {
            const spin = ease(t, 2.11, 2.89);
            const down = pulse(t, 2, 2.16, 2.84, 3);

            m.visible = t > 2 && t < 3;
            m.opacity = pulse(t, 2, 2.1, 2.89, 3);

            m.position = [
              pos(c),
              1.13 - .45 * down,
              lerp(-1.63, 1.63, spin)
            ];

            rotor.rotation = [
              0,
              (c % 2 ? -1 : 1) * TAU * 4 * spin,
              0
            ];
          });

          tiles.forEach((tile, original) => {
            const row = original % 4;
            const initial = original >> 2;

            // Round one has already moved this physical tile left by
            // its row number. Round two begins in that destination slot.

            const col = next
              ? (initial - row + 4) % 4
              : initial;

            const i = 4 * col + row;

            // ShiftRows moves the current byte to its next destination.

            const dest = (col - row + 4) % 4;
            const j = 4 * dest + row;

            // Flip the tile as the substitution roller reaches it.

            const flip = ease(
              roller.position[2] - pos(row),
              -.52,
              .52
            );

            const bump = 4 * flip * (1 - flip);

            // Complete zero, one, two or three individual hops.
            // A tile leaving the left edge passes under the tray before
            // emerging at the right edge.

            const travel = row * clamp((t - 1) / .99);
            const hop = Math.min(row, Math.floor(travel));
            const fraction = ease(travel - hop);
            const from = (col - hop + 4) % 4;

            const wrap = from === 0 && fraction > 0;

            const under = wrap
              ? pulse(fraction, 0, .24, .76, 1)
              : 0;

            const column = wrap
              ? 3 * ease(fraction, .18, .82)
              : from - fraction;

            // MixColumns produces a new byte in the destination slot.
            // Every output belongs to the same column as its four inputs.

            const hit = ease(
              t,
              2.11 + .195 * row,
              2.305 + .195 * row
            );

            const churn = 4 * hit * (1 - hit);

            tile.position = [
              pos(column),
              .516 + .36 * bump - .48 * under + .14 * churn,
              pos(row)
            ];

            tile.rotation = [
              0,
              TAU * (hit === 1 ? 0 : hit),
              PI * (flip < .5 ? flip : flip - 1)
            ];

            tile.layer = under > .52 ? -8 : 0;

            // Each operation reads the actual AES state for this round.
            // The second starting state shares the first result array.

            let byte;

            if (t >= 3.31) {
              byte = result[j];
            } else if (hit >= .5) {
              byte = mixed[j];
            } else if (t >= 2) {
              byte = shifted[j];
            } else if (flip >= .5) {
              byte = sub[i];
            } else {
              byte = start[i];
            }

            tile.setByte(byte);
          });
        }
      };
    }
  });
})();
