(() => {
  'use strict';

  window.Scene3D.define({
    id: '11',

    camera: {
      yaw: -.06,
      pitch: 1.16,
      yawRange: [-.46, .46],
      pitchRange: [.82, 1.43]
    },

    bounds: [
      [-2.85, 0, -2.03, 2.85, .24, 2.03],
      [-1.55, .16, -.96, 1.55, 2.26, 2.02],
      [.47, .2, -.31, 2.28, 1.51, 1.39],
      [.71, 1.51, -.09, 2.46, 2.77, 1.19],
      [1.87, .28, .42, 2.91, .49, 1.93]
    ],

    steps: [
      {
        ms: 1700,
        caption: 'Everyone can see the picture on this page.',
        alt: 'A folded sheet opens to show a boat with a triangular sail.'
      },
      {
        ms: 1950,
        caption: 'The owner uses a private key to sign this exact page.',
        alt: 'A teal stamp presses a patterned indigo seal beside the drawing.'
      },
      {
        ms: 2150,
        caption: 'Anyone with the public key can check the signature.',
        alt: 'A brass lens scans the boat. Its rings line up with the seal and a tick appears.'
      },
      {
        ms: 2800,
        caption: 'Change one sail and the same signature fails the check.',
        alt: 'A square sail replaces the triangle. The seal stays unchanged. The lens shows gaps and a cross.'
      }
    ],

    build({
      root, props, group, at, box, cylinder, lathe, torus, shadow,
      mesh, ease, pulse, lerp, PI, TAU
    }) {
      const { cream, brass, rod } = props;
      const ink = '#373352';

      const sheet = group(root);
      const fold = group(sheet, { layer: 11 });
      const print = group(fold, { layer: 1 });

      const desk = shadow(root, 0, .05, 3.79, 2.69, .34);

      function leaf(parent, x) {
        at(box(parent, 2.83, .098, 4.02, '#c98d5b', .105),
          x, .08, 0);

        at(box(parent, 2.83, .065, 4.02, cream, .105),
          x, .156, 0).layer = 1;
      }

      leaf(sheet, -1.415);
      leaf(fold, 1.415);

      at(box(sheet, .035, .012, 3.88, '#e7c595'),
        0, .192, 0).layer = 2;

      // The picture lies in the page's XZ plane.

      const art = at(
        group(sheet, { layer: 3 }),
        -1.42, .2, 0
      );

      function shape(parent, points, color, layer) {
        const face = mesh(
          parent,
          points.map(([x, z]) => [x, .012 * layer, z]),
          [points.map((_, i) => i)],
          color
        );

        face.twoSided = true;
        face.layer = layer;
      }

      // Sky, sun and water.

      at(box(art, 2.46, .022, 3.54, '#acdfe4', .17),
        0, 0, 0);

      at(cylinder(art, .334, .024, '#ffb639', 32),
        -.68, .02, -1.15).layer = 1;

      at(box(art, 2.46, .025, .98, '#358fae', .15),
        0, .019, 1.28).layer = 1;

      for (let i = 0; i < 5; i++) {
        const x = (i % 3 - 1) * .72 + (i > 2 ? .36 : 0);

        at(box(art, .42, .018, .061, '#b4f1ec', .03),
          x, .048, i < 3 ? 1.19 : 1.48).layer = 2;
      }

      // Hull, foresail, mast and pennant stay unchanged.

      shape(art, [
        [-1.08, .47], [1.08, .47],
        [.72, .94], [-.72, .94]
      ], ink, 3);

      shape(art, [
        [-.98, .31], [-.12, -.79], [-.12, .31]
      ], '#fff9e5', 3);

      rod(art, [0, .05, -1.37], [0, .05, .51],
        .04, ink).layer = 4;

      shape(art, [
        [0, -1.38], [.51, -1.2], [0, -1.04]
      ], '--proof', 5);

      // Only the large red sail changes.

      const sail = at(
        group(art, { layer: 5 }),
        .08, 0, 0
      );

      const triangle = group(sail);
      const square = group(sail);

      shape(triangle, [
        [0, -.98], [.94, .31], [0, .31]
      ], '#e85b43', 1);

      shape(square, [
        [0, -.98], [.94, -.98], [.94, .31], [0, .31]
      ], '#e85b43', 1);

      for (const [i, w] of [1.97, 1.02, .77].entries()) {
        at(box(print, w, .019, .092, i ? '#bd986d' : ink, .046),
          .4 + w / 2, .203, -1.51 + .255 * i).layer = 1;
      }

      // The two drawings have distinct registration patterns.
      // These illustrate message binding, not a signature algorithm.

      const patterns = {
        triangle: [0, 2, 5, 7, 10],
        square: [1, 3, 5, 8, 11]
      };

      const signed = 'triangle';

      const wax = at(
        props.seal(print),
        1.36, .26, .53
      );

      wax.layer = 3;

      function marks(parent, drawing, rings) {
        const row = group(parent, { layer: 4 });

        for (const slot of patterns[drawing]) {
          const a = slot * TAU / 12 + .28;

          const mark = rings
            ? torus(row, .096, .025, brass, 16, 6)
            : cylinder(row, .066, .035, cream, 14);

          at(mark,
            .41 * Math.cos(a),
            rings ? 0 : .1,
            .41 * Math.sin(a)
          );
        }

        return row;
      }

      // The signed pattern remains fixed even after the picture changes.

      marks(wax, signed, false);

      // A private signing stamp with a heavy brass foot and teal handle.

      const stamp = group(root, { layer: 16 });

      lathe(stamp, [
        [.76, 0],
        [.79, .06],
        [.79, .17],
        [.69, .24],
        [.34, .31],
        [.27, .41]
      ], brass, 32);

      lathe(stamp, [
        [.29, .37],
        [.25, .59],
        [.3, .84],
        [.51, 1.06],
        [.54, 1.24],
        [.47, 1.41],
        [.33, 1.5]
      ], '--secret', 32).layer = 1;

      at(torus(stamp, .296, .05, brass),
        0, .43, 0).layer = 1;

      at(cylinder(stamp, .22, .031, brass),
        0, 1.51, 0).layer = 3;

      // The public checking tool is an open magnifying glass.
      // It carries no private signing mechanism.

      const lens = group(root, { layer: 20 });

      const pane = cylinder(lens, .79, .018, '#9bdff2', 36);
      pane.opacity = .17;

      torus(lens, .84, .085, brass, 36).layer = 2;

      at(torus(lens, .757, .025, ink, 36),
        0, .006, 0).layer = 1;

      rod(lens, [.59, 0, .59], [1.35, 0, 1.35],
        .119, '#984e32').layer = 2;

      rod(lens, [.67, 0, .67], [.84, 0, .84],
        .146, brass).layer = 3;

      rod(lens, [1.29, 0, 1.29], [1.37, 0, 1.37],
        .14, brass).layer = 3;

      const register = group(lens, {
        scale: [1.31, 1, 1.31]
      });

      const match = marks(register, signed, true);
      const miss = marks(register, 'square', true);

      for (const ring of miss.children) {
        ring.color = '--attack';
      }

      const result = at(
        group(sheet, { layer: 25 }),
        1.95, .26, -.89
      );

      result.rotation[0] = -PI / 2;

      at(cylinder(result, .462, .04, cream),
        0, 0, 0).rotation[0] = PI / 2;

      const yes = props.verdict(result, true);
      const no = props.verdict(result, false);

      yes.layer = no.layer = 1;

      return {
        pose(step, p) {
          const t = step + p;

          // Step 1. Lift the folded page and open it around its crease.
          // The folded sheet stays centred as its footprint expands.

          const unfold = ease(t, .04, .95);
          const angle = PI * (1 - unfold);
          const center = 1.415 * (1 - unfold);

          const lift = 4 * unfold * (1 - unfold);
          const zoom = 1 - .29 * lift;

          sheet.position = [
            center * zoom,
            0,
            .54 * lift
          ];

          sheet.scale = [zoom, zoom, zoom];

          fold.rotation = [0, 0, angle];
          fold.position = [0, .5 * (1 - unfold), 0];

          print.visible = angle < PI / 2;

          desk.scale = [
            (.54 + .46 * unfold) * zoom,
            1,
            zoom
          ];

          desk.position = [0, 0, .05 + .54 * lift];

          // Step 2. The stamp leaves a mark belonging to this drawing.

          const down = pulse(t, 1.12, 1.44, 1.56, 1.9);

          stamp.opacity = pulse(t, 1, 1.16, 1.76, 1.99);
          stamp.visible = stamp.opacity > 0;

          stamp.position = [
            1.36,
            1.17 - .78 * down,
            .53
          ];

          stamp.rotation = [0, 0, -.32 * (1 - down)];

          const set = ease(t, 1.38, 1.55);

          const size =
            1.31 * set
            + .075 * pulse(t, 1.43, 1.55, 1.57, 1.76);

          wax.visible = set > 0;
          wax.scale = [size, 1, size];

          // Step 4 changes the drawing without changing its signature.

          const change = ease(t, 3.11, 3.36);
          const changed = change >= .5;

          sail.scale = [Math.abs(1 - 2 * change), 1, 1];

          triangle.visible = !changed;
          square.visible = changed;

          // Steps 3 and 4. Scan the current picture, then compare
          // its registration pattern with the original embossed marks.

          const scan =
            ease(t, 2.19, 2.69)
            - pulse(t, 3, 3.23, 3.43, 3.81);

          lens.opacity = ease(t, 2, 2.15);
          lens.visible = lens.opacity > 0;

          lens.position = [
            lerp(-1.19, 1.36, scan),
            .408,
            lerp(-.19, .53, scan)
          ];

          register.opacity = ease(scan, .63, .99);

          match.visible = !changed;
          miss.visible = changed;

          const show =
            pulse(t, 2.71, 2.89, 3, 3.1)
            + ease(t, 3.82, 3.97);

          result.visible = show > 0;
          result.scale = [show, show, show];

          yes.visible = !changed;
          no.visible = changed;
        }
      };
    }
  });
})();
