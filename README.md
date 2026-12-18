# Virtual CNC Machine

An interactive browser-based simulation of a **4-axis vertical CNC milling machine**. The project combines manual machine controls, a starter G-code interpreter, a 3D machine viewport, toolpath visualization, and an extensible material-removal engine.

> **Project status:** Early scaffold. The current viewport and motion model are educational visualizations, not a validated industrial CNC controller. Collision checking and physically accurate stock removal are planned modules, not yet implemented.

## Target machine

- **X, Y, Z:** Linear axes, in millimetres.
- **A:** Rotary axis around the machine X axis, in degrees.
- **Operation modes:** Manual jogging and G-code execution.
- **Initial controller model:** Fanuc-style educational subset.
- **Initial stock:** Rectangular billet, configurable dimensions.
- **Initial tool:** Flat end mill, configurable diameter.

## Technology

- React + TypeScript + Vite
- Three.js through React Three Fiber and Drei
- Zustand for shared machine state
- CodeMirror for G-code editing
- Vitest for unit tests

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Current scaffold capabilities

- Four-axis state model and manual jog controls.
- Starter parser for G00, G01, G02, G03, G20, G21, G90, G91, G94, G17, M03, M04, M05, M30, F, S and T.
- Preview of linear rapid/feed moves as 3D lines.
- Start, pause, stop and single-block stepping.
- Adjustable stock dimensions and a prototype voxel stock model (2 mm cells).
- Material removal along powered G01 feed moves using a sampled flat-end-mill sweep.
- Rotary A-axis coordinate transform about machine X in the stock-removal calculation.
- Unit tests for core G-code parsing, soft-limit checks and stock removal.

## Architecture

```text
src/
  app/                 Application shell and layout
  components/          Reusable UI controls and panels
  cnc/
    gcode/             Lexer, parser, modal state and motion blocks
    controller/        Manual jogging and execution state
    machine/           Axis definitions and machine configuration
  simulation/
    toolpath/          Motion-to-toolpath conversion
    stock/             Stock model and material-removal interface
    collision/         Reserved for tool/fixture/stock checks
  scene/               Three.js machine and workpiece visualization
  store/               Shared Zustand state
  types/               Shared domain types
```

## Planned engineering milestones

1. **Foundation:** app shell, machine state, camera, axes and UI.
2. **Controller:** manual jogging, homing, soft limits, feed and spindle controls.
3. **G-code:** modal interpreter, validation, canned cycles and diagnostics.
4. **Toolpaths:** interpolation, rotary-axis transforms and playback.
5. **Material removal:** voxel or adaptive distance-field stock model with swept-tool subtraction.
6. **Safety checks:** tool/stock/fixture collision detection, travel limits and warnings.
7. **Engineering validation:** compare sample programs against known toolpaths and document assumptions.

## Important simulation assumptions

The A axis is modelled as rotation about machine X (A-axis). This is a common fourth-axis arrangement, but real machines differ. Machine kinematics, rotary centre, travel limits, tool offsets, work offsets and controller dialect must be configurable before the simulator is used to validate real machining programs.

The current stock-removal method is a sampled voxel-centre approximation. It supports straight G01 cuts with a fixed 8 mm flat end mill and 18 mm flute length; rapid moves do not cut. G02/G03 arcs are diagnosed but are not simulated yet. Feed override is currently a UI control only. Collision checks, cutter compensation, tool/work offsets, canned cycles and detailed machine kinematics are not complete.

The application does not connect to physical machine hardware and must not be used to control a real CNC machine.
