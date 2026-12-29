# Fourier Lab

An interactive classroom demonstration of real and complex Fourier series. Explore ten periodic functions, draw five closed curves, and compare harmonic orders from 1 through 50.

![A square wave reconstructed from five odd sine terms](examples/square-wave.png)

## Run the lab

For a quick classroom demo, open the separate standalone HTML file in a current browser. The graph, controls, fonts and math work offline.

For development, extract this folder and open it in VS Code. With Node.js 20 or newer, run the following commands in the folder containing package.json.

```sh
npm test
npm run dev
```

Open [the local lab](http://127.0.0.1:4173/). Stop the server with Control+C. To change the port on macOS, use `PORT=4174 npm run dev`. No package installation or API keys are required. The source uses JavaScript modules, so serve it over HTTP when developing.

## Five-minute demonstration

1. Open **Guide** and select **Start with one sine term**. Play the animation and pause near a time when the moving dot is at its maximum. The tip of the rotating vector has the same height as the point on the graph.
2. Raise **N** from 1 to 2, 3, 5 and 9. Ask why the first change left the graph unchanged. Open **Equation** and expand the coefficient calculation.
3. Choose **3D** and drag. The colored layers are the nonzero harmonics. The front curve includes the mean and all terms through N. Select **Harmonics** to isolate an individual term.
4. Compare 9 with 49 in **Convergence** by changing N. Near a jump, the main ripple becomes narrower. Its height approaches about 9% of the size of the jump above the upper level. The orange hollow endpoints mark excluded one-sided limits.
5. Switch to **Geometry** and choose **Star**. Try N = 1, 4, 6 and 16. Watch the tips sharpen. Choose **Heart** and compare 3 with 4. The fourth order is exact.

![The five odd harmonics and their sum in 3D](examples/harmonics-3d.png)

## Controls

| Action | Result |
| --- | --- |
| Play or Space with the page focused | Start or stop rotation |
| Drag the angle slider | Inspect a specific phase |
| Click the 2D wave graph | Move the marker to a horizontal position |
| Plus or minus | Change the highest included harmonic |
| Arrow keys with the graph focused | Change the angle in 2D or rotate in 3D |
| Present | Expand the plot and controls for projection |
| Escape | Leave the presentation |
| Download icon | Export the current graph as a PNG |
| Coefficients, then Download CSV | Save all terms through the chosen order |

The two signal visibility switches keep at least one of the original and the Fourier sum visible. The rotating-circle control is disabled when there are no rotating terms. In 3D, at most eight nonzero layers are shown behind the complete result so dense stacks remain legible. A shape with only one contributing frequency has no earlier nonzero approximation to show.

## Mathematical conventions

- Waveforms use a reference interval of 2π and display two periods. The mean is a₀/2. A positive integer n contributes aₙ cos(nx) + bₙ sin(nx). The imaginary part of (bₙ + i aₙ) exp(inx) is exactly that term.
- The ten choices are square, sawtooth, triangle, sine, cosine, rectified sine, constant, tangent-like, composite and piecewise complex wave. The last is a real-valued piecewise function. The tangent example repeats a bounded segment of tan(0.4x) from [−π, π).
- The wave coefficients use closed forms except for the tangent segment, which uses composite Simpson integration with 16,384 subintervals on [0, π]. Discontinuous original curves are drawn as separate segments. A finite Fourier sum is continuous.
- Geometry uses z = x + iy and includes every signed index from −N through N. The axes use the same length scale. A negative frequency rotates clockwise. For shapes, the order in which the vectors are drawn is sorted by magnitude, which leaves their sum unchanged.
- The circle and normalized heart use their exact finite expansions. Polygon coefficients come from the jumps in the velocity of a constant-speed path around the perimeter. The triangle uses the exact equilateral coordinate √3/2 in place of the rounded 0.866.
- The spectrum reports magnitude. The mean magnitude is |a₀/2| for real signals. The coefficient table shows six decimal places. The CSV preserves the computed values.
- The 3D view uses a Three.js orthographic camera, matrices and vectors. The projected paths are drawn on a high-resolution Canvas 2D surface, so a classroom computer can display them even without WebGL.

![An approximation to a five-pointed star](examples/star.png)

## Project files

| Path | Purpose |
| --- | --- |
| `index.html`, `style.css` | User interface and responsive presentation layout |
| `src/math.js` | Signals, curves, coefficients and reconstruction |
| `src/plot.js` | Epicycles, 2D traces and 3D projection |
| `src/analysis.js` | Equations, derivations, charts and CSV output |
| `src/main.js`, `src/icons.js` | Interaction, playback, graph export and icons |
| `assets/` | Local fonts, mark, libraries and third-party notices |
| `test/series.test.js` | Numerical, equation and plotting checks |
| `scripts.mjs`, `vercel.json` | Local static server and build configuration |

## Verification and static build

`npm test` checks all 510 real coefficient pairs against midpoint integration with 65,536 samples and all 505 complex coefficients against a 30,000-sample direct transform. The per-component tolerance for these independent numerical checks is 10⁻⁷. Additional tests cover finite expansions, convergence, jumps, KaTeX expressions, coordinate validity and control references.

```sh
npm run build
node scripts.mjs serve --dist
```

The build copies only the application into `dist/`. The supplied Vercel configuration uses `npm run build` and that output folder. Building the project performs no publication. Use the project folder as the repository root when preparing a release.

## Third-party software

Three.js r169, KaTeX 0.16.47 and Lucide icons are included with their notices in `assets/vendor/`. Inter and Manrope are included under the SIL Open Font License in `assets/fonts/`. KaTeX font licensing is covered by the corresponding distribution notice. The application makes no analytics requests and has no server-side storage.
