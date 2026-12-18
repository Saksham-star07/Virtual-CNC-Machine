import { useEffect } from "react";
import { Activity, AlertTriangle, Box, CircleStop, Code2, Cpu, Gauge, Home, Layers3, Play, RotateCcw, RotateCw, Settings2, SkipForward, Square, Wrench } from "lucide-react";
import CodeMirror from "@uiw/react-codemirror";
import { useCncStore } from "../store/useCncStore";
import { DEFAULT_GCODE, type AxisName } from "../types/cnc";
import MachineScene from "../scene/MachineScene";

const AXES: AxisName[] = ["X", "Y", "Z", "A"];
const JOG_STEPS = [0.1, 1, 10];

function App() {
  const {
    position, gcode, blocks, diagnostics, currentBlock, runState, feedOverride, stock, stockGrid, removedVoxels,
    setGCode, jog, reset, start, pause, stop, step, tick, setFeedOverride, setStock,
  } = useCncStore();

  useEffect(() => {
    const timer = window.setInterval(() => tick(), 650);
    return () => window.clearInterval(timer);
  }, [tick]);

  useEffect(() => {
    if (!gcode) setGCode(DEFAULT_GCODE);
  }, [gcode, setGCode]);

  const activeBlock = blocks[Math.max(0, currentBlock - 1)];
  const errors = diagnostics.filter((item) => item.severity === "error");
  const warnings = diagnostics.filter((item) => item.severity === "warning");

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Cpu size={21} /></div>
          <div><strong>VIRTUAL CNC</strong><span>4-AXIS MACHINING CENTER</span></div>
        </div>
        <div className="topbar-meta"><span className="live-dot" /> SIMULATION ENVIRONMENT <span className="topbar-divider" /> EDUCATIONAL BUILD v0.1</div>
        <button className="icon-button" title="Settings"><Settings2 size={18} /></button>
      </header>

      <section className="workspace">
        <aside className="left-rail">
          <button className="rail-button active" title="Machine"><Cpu size={19} /></button>
          <button className="rail-button" title="Programs"><Code2 size={19} /></button>
          <button className="rail-button" title="Tools"><Wrench size={19} /></button>
          <button className="rail-button" title="Stock"><Layers3 size={19} /></button>
          <div className="rail-bottom"><button className="rail-button" title="Home"><Home size={19} /></button></div>
        </aside>

        <section className="main-column">
          <div className="page-heading">
            <div><div className="eyebrow">MACHINE CONTROL / OVERVIEW</div><h1>Machining workspace</h1><p>Virtual 4-axis vertical machining center</p></div>
            <div className="machine-chip"><span className="live-dot" /> MACHINE READY</div>
          </div>

          <div className="status-strip">
            <div><span>CONTROLLER</span><strong><Activity size={14} /> {runState.toUpperCase()}</strong></div>
            <div><span>ACTIVE TOOL</span><strong><Wrench size={14} /> T{activeBlock?.toolNumber ?? 1} · FLAT ENDMILL</strong></div>
            <div><span>SPINDLE</span><strong><Gauge size={14} /> {activeBlock?.spindleSpeed ?? 0} RPM <small>{(activeBlock?.spindleSpeed ?? 0) > 0 ? "ON" : "OFF"}</small></strong></div>
            <div><span>PROGRAM BLOCK</span><strong>{Math.min(currentBlock, blocks.length)} / {blocks.length}</strong></div>
          </div>

          <div className="viewport-card">
            <div className="panel-heading"><div><Box size={16} /><strong>3D MACHINE VIEWPORT</strong></div><span>ORBIT · PAN · ZOOM</span></div>
            <MachineScene />
            <div className="viewport-legend"><span><i className="legend-x" /> X AXIS</span><span><i className="legend-y" /> Y AXIS</span><span><i className="legend-z" /> Z AXIS</span><span><i className="legend-a" /> A ROTARY</span></div>
          </div>

          <div className="lower-grid">
            <section className="panel position-panel">
              <div className="panel-heading"><div><Activity size={16} /><strong>LIVE AXIS POSITION</strong></div><span>MM / DEG</span></div>
              <div className="axis-grid">
                {AXES.map((axis) => <div className="axis-readout" key={axis}><span>{axis} AXIS</span><strong>{position[axis].toFixed(2)}<small>{axis === "A" ? "°" : "mm"}</small></strong></div>)}
              </div>
              <div className="jog-heading">MANUAL JOG <span>INCREMENTAL</span></div>
              <div className="jog-grid">
                {AXES.map((axis) => <div className="jog-row" key={axis}><b>{axis}</b>{JOG_STEPS.map((amount) => <button key={amount} onClick={() => jog(axis, amount)} title={`Jog +${amount}`}>+{amount}</button>)}{JOG_STEPS.map((amount) => <button key={-amount} onClick={() => jog(axis, -amount)} title={`Jog -${amount}`}>−{amount}</button>)}</div>)}
              </div>
              <button className="secondary-button full-button" onClick={reset}><Home size={14} /> RESET MACHINE & STOCK</button>
            </section>

            <section className="panel stock-panel">
              <div className="panel-heading"><div><Box size={16} /><strong>WORKPIECE SETUP</strong></div><span>RECTANGULAR STOCK</span></div>
              <div className="stock-fields">
                {(["x", "y", "z"] as const).map((dimension) => <label key={dimension}><span>{dimension.toUpperCase()} DIMENSION (MM)</span><input type="number" min="1" max="500" value={stock[dimension]} onChange={(event) => setStock({ ...stock, [dimension]: Math.max(1, Number(event.target.value)) })} /></label>)}
              </div>
              <div className="stock-note"><AlertTriangle size={14} /> Coarse {stockGrid.cellSize.toFixed(1)} mm voxel stock. Powered G01 moves remove material; this educational model is not a validated CAM verification kernel.</div><div className="removed-readout"><span>VOXELS REMOVED</span><strong>{removedVoxels.toLocaleString()}</strong></div>
              <div className="feed-control"><label htmlFor="feed">FEED OVERRIDE (DISPLAY) <strong>{feedOverride}%</strong></label><input id="feed" type="range" min="10" max="150" value={feedOverride} onChange={(event) => setFeedOverride(Number(event.target.value))} /></div>
            </section>
          </div>
        </section>

        <aside className="right-column">
          <section className="panel program-panel">
            <div className="panel-heading"><div><Code2 size={16} /><strong>G-CODE PROGRAM</strong></div><span>EDITOR</span></div>
            <div className="editor-toolbar"><span>MAIN_PROGRAM.NC</span><button onClick={() => setGCode(DEFAULT_GCODE)}>LOAD SAMPLE</button></div>
            <CodeMirror value={gcode} height="330px" theme="dark" onChange={setGCode} basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }} />
            <div className="program-actions">
              <button className="run-button" onClick={start} disabled={errors.length > 0}><Play size={15} fill="currentColor" /> RUN</button>
              <button className="secondary-button" onClick={pause}><Square size={14} /> {runState === "paused" ? "RESUME" : "PAUSE"}</button>
              <button className="secondary-button" onClick={step}><SkipForward size={14} /> STEP</button>
              <button className="danger-button" onClick={stop}><CircleStop size={14} /> STOP</button>
            </div>
            <div className="program-foot"><span>{blocks.length} MOTION BLOCKS</span><span>{diagnostics.length} DIAGNOSTICS</span></div>
          </section>

          <section className="panel diagnostics-panel">
            <div className="panel-heading"><div><AlertTriangle size={16} /><strong>PROGRAM DIAGNOSTICS</strong></div><span>{diagnostics.length} ITEMS</span></div>
            {diagnostics.length === 0 ? <div className="empty-state"><span className="success-icon">✓</span><div><strong>No parser warnings</strong><small>Run the sample program to preview motion.</small></div></div> : <div className="diagnostic-list">{diagnostics.map((item, index) => <div className={item.severity} key={index}><b>L{item.line}</b><span>{item.message}</span></div>)}</div>}
            <div className="diagnostic-summary"><span>{errors.length} ERRORS</span><span>{warnings.length} WARNINGS</span></div>
          </section>

          <section className="panel rotary-panel">
            <div className="panel-heading"><div><RotateCw size={16} /><strong>ROTARY A-AXIS</strong></div><span>4TH AXIS</span></div>
            <div className="rotary-value">{position.A.toFixed(1)}<small>°</small></div>
            <div className="rotary-actions"><button onClick={() => jog("A", -90)}><RotateCcw size={14} /> −90°</button><button onClick={() => jog("A", 90)}><RotateCw size={14} /> +90°</button></div>
            <small className="rotary-caption">Rotation about machine X axis</small>
          </section>
        </aside>
      </section>
      <footer className="app-footer"><span>VIRTUAL CNC MACHINE · ENGINEERING SIMULATION</span><span>NOT FOR CONTROL OF PHYSICAL MACHINE TOOLS</span></footer>
    </main>
  );
}

export default App;
