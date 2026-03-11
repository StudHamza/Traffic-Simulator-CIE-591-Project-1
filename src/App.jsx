import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

function erlangB(N, A) {
  if (A <= 0) return 0;
  if (N === 0) return 1;
  let inv = 1.0;
  for (let k = 1; k <= N; k++) inv = 1 + (k / A) * inv;
  return 1.0 / inv;
}

function erlangC(N, A) {
  if (A <= 0) return 0;
  if (A >= N) return 1;
  const B = erlangB(N, A);
  const d = N - A * (1 - B);
  return d <= 0 ? 1 : Math.min(1, Math.max(0, (N * B) / d));
}

function erlangCDelay(N, A, t, H) {
  return erlangC(N, A) * Math.exp(-((N - A) * t) / H);
}

function findTrunksB(A, gos) {
  for (let N = 1; N <= 1000; N++) if (erlangB(N, A) <= gos) return N;
  return null;
}

function findTrunksC(A, gos) {
  for (let N = Math.ceil(A) + 1; N <= 2000; N++) if (erlangC(N, A) <= gos) return N;
  return null;
}

function findMaxTrafficB(N, gos) {
  let lo = 0, hi = N * 10;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; erlangB(N, m) <= gos ? lo = m : hi = m; }
  return (lo + hi) / 2;
}

function findMaxTrafficC(N, gos) {
  let lo = 0, hi = N - 0.001;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; erlangC(N, m) <= gos ? lo = m : hi = m; }
  return (lo + hi) / 2;
}

const VALIDATION_DATA = [
  { N: 1,   A: 0.5,  expected: 0.3333, desc: "N=1, A=0.5E"   },
  { N: 5,   A: 2.0,  expected: 0.0367, desc: "N=5, A=2E"     },
  { N: 10,  A: 5.0,  expected: 0.0184, desc: "N=10, A=5E"    },
  { N: 20,  A: 12.0, expected: 0.0166, desc: "N=20, A=12E"   },
  { N: 30,  A: 20.0, expected: 0.0144, desc: "N=30, A=20E"   },
  { N: 50,  A: 37.0, expected: 0.0106, desc: "N=50, A=37E"   },
  { N: 100, A: 80.0, expected: 0.0112, desc: "N=100, A=80E"  },
];

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #fff; }

  .app { min-height: 100vh; background: #fff; color: #111; font-family: 'Geist Mono', monospace; font-size: 13px; }

  .hdr { display: flex; align-items: baseline; gap: 20px; padding: 16px 28px; border-bottom: 2px solid #111; }
  .hdr-title { font-size: 14px; font-weight: 600; }
  .hdr-sub { font-size: 11px; color: #999; }

  .layout { display: grid; grid-template-columns: 196px 1fr; min-height: calc(100vh - 54px); }

  .side { border-right: 1px solid #e5e5e5; padding: 20px 0; background: #fafafa; }
  .side-label { font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: #bbb; padding: 0 16px; margin-bottom: 5px; }
  .side-section { margin-bottom: 20px; }
  .nav-btn { display: block; width: 100%; padding: 7px 16px; background: none; border: none; border-left: 2px solid transparent; cursor: pointer; text-align: left; font-family: 'Geist Mono', monospace; font-size: 12px; color: #999; transition: color 0.1s; }
  .nav-btn:hover { color: #111; }
  .nav-btn.active { color: #111; font-weight: 600; border-left-color: #111; }
  .side-hr { border: none; border-top: 1px solid #e5e5e5; margin: 0 16px 16px; }

  .main { padding: 30px 36px; overflow-y: auto; }
  .pg-title { font-size: 17px; font-weight: 600; margin-bottom: 2px; }
  .pg-sub { font-size: 11px; color: #999; margin-bottom: 24px; }

  .card { border: 1px solid #e5e5e5; border-radius: 3px; padding: 18px; margin-bottom: 14px; }
  .card-title { font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; color: #bbb; margin-bottom: 14px; }

  .g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .g3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
  .g4 { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 10px; }
  .g5 { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 10px; }
  .gcmp { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .gcs  { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; }

  .field { display: flex; flex-direction: column; gap: 5px; }
  .field label { font-size: 10px; color: #999; }
  .field input, .field select { background: #fff; border: 1px solid #e5e5e5; border-radius: 2px; padding: 7px 10px; color: #111; font-family: 'Geist Mono', monospace; font-size: 13px; outline: none; transition: border-color 0.1s; }
  .field input:focus, .field select:focus { border-color: #111; }

  .btn { padding: 8px 18px; border-radius: 2px; border: 1px solid #111; cursor: pointer; font-family: 'Geist Mono', monospace; font-size: 11px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; transition: all 0.1s; }
  .btn-p { background: #111; color: #fff; }
  .btn-p:hover { background: #333; }
  .btn-g { background: #fff; color: #111; }
  .btn-g:hover { background: #f5f5f5; }

  .mode-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 18px; }
  .mode-card { padding: 12px; border: 1px solid #e5e5e5; border-radius: 3px; cursor: pointer; background: #fff; transition: border-color 0.1s; }
  .mode-card:hover { border-color: #aaa; }
  .mode-card.active { border: 2px solid #111; }
  .mode-n { font-size: 20px; font-weight: 600; color: #ddd; margin-bottom: 3px; }
  .mode-card.active .mode-n { color: #111; }
  .mode-t { font-size: 11px; font-weight: 600; margin-bottom: 2px; }
  .mode-d { font-size: 10px; color: #aaa; }

  .formula { font-size: 11px; color: #888; padding: 8px 12px; background: #f5f5f5; border-left: 2px solid #333; border-radius: 2px; margin-bottom: 14px; line-height: 1.7; }
  .info { font-size: 11px; color: #888; padding: 7px 12px; background: #f5f5f5; border-radius: 2px; margin-bottom: 12px; }

  .result { border: 1px solid #111; border-radius: 3px; padding: 14px 16px; margin-top: 12px; }
  .rrow { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px solid #f0f0f0; }
  .rrow:last-child { border-bottom: none; }
  .rlabel { font-size: 11px; color: #999; }
  .rval { font-size: 14px; font-weight: 600; }
  .rval.lo { font-size: 13px; font-weight: 400; color: #888; }

  .tabs { display: flex; border-bottom: 1px solid #e5e5e5; margin-bottom: 18px; }
  .tab { padding: 8px 14px; background: none; border: none; border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer; font-family: 'Geist Mono', monospace; font-size: 11px; color: #aaa; text-transform: uppercase; letter-spacing: 0.06em; transition: all 0.1s; }
  .tab:hover { color: #111; }
  .tab.active { color: #111; border-bottom-color: #111; font-weight: 600; }

  .tblhead { padding: 6px 10px; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: #bbb; border-bottom: 1px solid #e5e5e5; }
  .tblrow { padding: 7px 10px; font-size: 12px; border-bottom: 1px solid #f5f5f5; }
  .tblrow:last-child { border-bottom: none; }
  .tblrow:nth-child(even) { background: #fafafa; }

  .pass { font-weight: 600; }
  .fail { color: #bbb; }

  .scenario { border: 1px solid #333; border-radius: 3px; padding: 14px 18px; background: #fafafa; margin-bottom: 16px; }
  .scenario p { font-style: italic; line-height: 1.7; font-size: 13px; }

  .cmp-card { padding: 16px; border: 1px solid #e5e5e5; border-radius: 3px; }
  .cmp-card.A { border: 2px solid #111; }
  .big { font-size: 42px; font-weight: 600; line-height: 1; margin-bottom: 2px; }
  .big-sub { font-size: 9px; letter-spacing: 0.12em; text-transform: uppercase; color: #bbb; margin-bottom: 12px; }
  .note { font-size: 11px; line-height: 1.7; color: #aaa; border-left: 2px solid #e5e5e5; padding-left: 10px; margin-top: 10px; }
  .analysis { font-size: 12px; line-height: 1.8; color: #444; padding: 14px; background: #fafafa; border-radius: 2px; }

  .chart-bg { background: #fafafa; border-radius: 3px; padding: 14px 6px 6px; }
  .scroll { overflow-x: auto; }
`;

export default function App() {
  const [page, setPage]   = useState("calculator");
  const [model, setModel] = useState("B");
  const [mode, setMode]   = useState(0);
  const [inp, setInp]     = useState({ N:"10", A:"5", lambda:"1200", H:"3", GoS:"0.01", t:"1" });
  const [result, setResult] = useState(null);
  const [viz, setViz]     = useState("erlB");

  const set = (k, v) => setInp(p => ({ ...p, [k]: v }));

  const calc = () => {
    const N = parseInt(inp.N), A = parseFloat(inp.A);
    const GoS = parseFloat(inp.GoS), t = parseFloat(inp.t), H = parseFloat(inp.H);
    const Alh = (parseFloat(inp.lambda) / 60) * H;
    if (mode === 0) {
      if (model === "B") setResult({ m:"gB", N, A, b: erlangB(N,A) });
      else               setResult({ m:"gC", N, A, c: erlangC(N,A), pd: erlangCDelay(N,A,t,H), t, H });
    } else if (mode === 1) {
      const Av = Alh > 0 ? Alh : A;
      if (model === "B") { const Nm = findTrunksB(Av,GoS); setResult({ m:"tB", A:Av, GoS, Nm, ach: Nm?erlangB(Nm,Av):null }); }
      else               { const Nm = findTrunksC(Av,GoS); setResult({ m:"tC", A:Av, GoS, Nm, ach: Nm?erlangC(Nm,Av):null }); }
    } else {
      if (model === "B") setResult({ m:"cB", N, GoS, Amax: findMaxTrafficB(N,GoS) });
      else               setResult({ m:"cC", N, GoS, Amax: findMaxTrafficC(N,GoS) });
    }
  };

  const vizData = useMemo(() => {
    if (viz === "erlB") {
      const ns=[5,10,15,20,30,50]; const data=[];
      for (let A=0.5;A<=40;A+=0.5) { const p={A:+A.toFixed(1)}; ns.forEach(n=>{p[`N=${n}`]=+(erlangB(n,A)*100).toFixed(4);}); data.push(p); }
      return { data, keys: ns.map(n=>`N=${n}`) };
    } else if (viz === "trunks") {
      const gs=[0.01,0.02,0.05,0.1]; const data=[];
      for (let A=1;A<=50;A++) { const p={A}; gs.forEach(g=>{p[`${(g*100).toFixed(0)}%`]=findTrunksB(A,g);}); data.push(p); }
      return { data, keys: gs.map(g=>`${(g*100).toFixed(0)}%`) };
    } else {
      const ns=[10,15,20,30]; const data=[];
      for (let A=1;A<=40;A++) { const p={A}; ns.forEach(n=>{if(A<n)p[`N=${n}`]=+(erlangC(n,A)*100).toFixed(3);}); data.push(p); }
      return { data, keys: ns.map(n=>`N=${n}`) };
    }
  }, [viz]);

  const cs = useMemo(() => {
    const A=60, GoS=0.01;
    const NB=findTrunksB(A,GoS), NC=findTrunksC(A,GoS);
    return { A, NB, NC, gB: NB?erlangB(NB,A):null, gC: NC?erlangC(NC,A):null };
  }, []);

  const val = useMemo(() => VALIDATION_DATA.map(r => {
    const comp = erlangB(r.N, r.A);
    const err = Math.abs(comp - r.expected) / r.expected;
    return { ...r, comp: comp.toFixed(6), err:(err*100).toFixed(4), pass: err<0.05 };
  }), []);

  const STROKES = ["#111","#555","#888","#aaa","#ccc","#ddd"];

  const navPages = [
    { id:"calculator", label:"Calculator" },
    { id:"visualizer", label:"Visualizer" },
    { id:"validation", label:"Validation" },
    { id:"casestudy",  label:"Case Study" },
  ];

  return (
    <>
      <style>{CSS}</style>
      <div className="app">
        <div className="hdr">
          <span className="hdr-title">Traffic Engineering Calculator</span>
          <span className="hdr-sub">CIE 591 · Spring 2026 · Erlang B / C</span>
        </div>

        <div className="layout">
          <div className="side">
            <div className="side-section">
              <div className="side-label">Modules</div>
              {navPages.map(n => (
                <button key={n.id} className={`nav-btn ${page===n.id?"active":""}`} onClick={()=>setPage(n.id)}>{n.label}</button>
              ))}
            </div>
            <hr className="side-hr"/>
            <div className="side-section">
              <div className="side-label">Model</div>
              <button className={`nav-btn ${model==="B"?"active":""}`} onClick={()=>setModel("B")}>Erlang B</button>
              <button className={`nav-btn ${model==="C"?"active":""}`} onClick={()=>setModel("C")}>Erlang C</button>
            </div>
            <hr className="side-hr"/>
            <div className="side-section">
              <div className="side-label">Active</div>
              <div style={{padding:"0 16px",fontSize:11,color:"#aaa",lineHeight:1.9}}>
                {model==="B"?"Erlang B":"Erlang C"}<br/>
                {["GoS Eval","Trunking","Capacity"][mode]}
              </div>
            </div>
          </div>

          <div className="main">

            {/* CALCULATOR */}
            {page==="calculator" && <>
              <div className="pg-title">Calculator</div>
              <div className="pg-sub">GoS evaluation · trunk dimensioning · traffic capacity</div>

              <div className="mode-grid">
                {[
                  {t:"GoS Evaluation",   d:"N + A → blocking prob"},
                  {t:"Trunking",         d:"A + GoS → min trunks"},
                  {t:"Traffic Capacity", d:"N + GoS → max traffic"},
                ].map((m,i) => (
                  <div key={i} className={`mode-card ${mode===i?"active":""}`} onClick={()=>{setMode(i);setResult(null);}}>
                    <div className="mode-n">0{i+1}</div>
                    <div className="mode-t">{m.t}</div>
                    <div className="mode-d">{m.d}</div>
                  </div>
                ))}
              </div>

              <div className="card">
                <div className="card-title">Input</div>
                <div className="formula">
                  {model==="B"
                    ? "Erlang B: B(N,A) = 1 / Σ(k=0..N) A^k/k!   Iterative: inv(k) = 1 + (k/A)·inv(k−1)"
                    : "Erlang C: C(N,A) = N·B / [N − A·(1−B)]     P(W>t) = C·exp[−(N−A)t/H]"}
                </div>

                {mode===0 && <div className="g2">
                  <div className="field"><label>Trunks N</label><input type="number" value={inp.N} onChange={e=>set("N",e.target.value)} min="1"/></div>
                  <div className="field"><label>Traffic A (Erlangs)</label><input type="number" value={inp.A} onChange={e=>set("A",e.target.value)} step="0.1"/></div>
                  {model==="C" && <>
                    <div className="field"><label>Delay threshold t (min)</label><input type="number" value={inp.t} onChange={e=>set("t",e.target.value)} step="0.1"/></div>
                    <div className="field"><label>Holding time H (min)</label><input type="number" value={inp.H} onChange={e=>set("H",e.target.value)} step="0.1"/></div>
                  </>}
                </div>}

                {mode===1 && <>
                  <div className="info">A = λ × H / 60 = {((parseFloat(inp.lambda)/60)*parseFloat(inp.H)).toFixed(2)} Erlangs</div>
                  <div className="g3">
                    <div className="field"><label>Calling rate λ (calls/hr)</label><input type="number" value={inp.lambda} onChange={e=>set("lambda",e.target.value)}/></div>
                    <div className="field"><label>Holding time H (min)</label><input type="number" value={inp.H} onChange={e=>set("H",e.target.value)}/></div>
                    <div className="field"><label>Target GoS</label><input type="number" value={inp.GoS} onChange={e=>set("GoS",e.target.value)} step="0.001"/></div>
                  </div>
                </>}

                {mode===2 && <div className="g2">
                  <div className="field"><label>Trunks N</label><input type="number" value={inp.N} onChange={e=>set("N",e.target.value)}/></div>
                  <div className="field"><label>Max allowable GoS</label><input type="number" value={inp.GoS} onChange={e=>set("GoS",e.target.value)} step="0.001"/></div>
                </div>}

                <div style={{marginTop:16,display:"flex",gap:8}}>
                  <button className="btn btn-p" onClick={calc}>Calculate</button>
                  <button className="btn btn-g" onClick={()=>setResult(null)}>Clear</button>
                </div>
              </div>

              {result && <div className="result">
                {result.m==="gB" && <>
                  <div className="rrow"><span className="rlabel">Model</span><span className="rval">Erlang B</span></div>
                  <div className="rrow"><span className="rlabel">Trunks N</span><span className="rval">{result.N}</span></div>
                  <div className="rrow"><span className="rlabel">Offered Traffic</span><span className="rval">{result.A} E</span></div>
                  <div className="rrow"><span className="rlabel">Blocking Probability</span><span className="rval">{(result.b*100).toFixed(4)}%</span></div>
                  <div className="rrow"><span className="rlabel">Traffic Carried</span><span className="rval lo">{(result.A*(1-result.b)).toFixed(3)} E</span></div>
                  <div className="rrow"><span className="rlabel">Traffic Lost</span><span className="rval lo">{(result.A*result.b).toFixed(3)} E</span></div>
                </>}
                {result.m==="gC" && <>
                  <div className="rrow"><span className="rlabel">Model</span><span className="rval">Erlang C</span></div>
                  <div className="rrow"><span className="rlabel">Trunks N</span><span className="rval">{result.N}</span></div>
                  <div className="rrow"><span className="rlabel">Offered Traffic</span><span className="rval">{result.A} E</span></div>
                  <div className="rrow"><span className="rlabel">P(delay &gt; 0)</span><span className="rval">{(result.c*100).toFixed(4)}%</span></div>
                  <div className="rrow"><span className="rlabel">P(delay &gt; {result.t} min)</span><span className="rval">{(result.pd*100).toFixed(4)}%</span></div>
                  <div className="rrow"><span className="rlabel">Utilization A/N</span><span className="rval lo">{((result.A/result.N)*100).toFixed(1)}%</span></div>
                </>}
                {(result.m==="tB"||result.m==="tC") && <>
                  <div className="rrow"><span className="rlabel">Model</span><span className="rval">{result.m==="tB"?"Erlang B":"Erlang C"}</span></div>
                  <div className="rrow"><span className="rlabel">Offered Traffic</span><span className="rval">{result.A.toFixed(3)} E</span></div>
                  <div className="rrow"><span className="rlabel">Target GoS</span><span className="rval">{(result.GoS*100).toFixed(2)}%</span></div>
                  <div className="rrow"><span className="rlabel">Required Trunks</span><span className="rval">{result.Nm ?? "—"}</span></div>
                  <div className="rrow"><span className="rlabel">Achieved GoS</span><span className="rval lo">{result.ach!==null?(result.ach*100).toFixed(4)+"%":"—"}</span></div>
                </>}
                {(result.m==="cB"||result.m==="cC") && <>
                  <div className="rrow"><span className="rlabel">Model</span><span className="rval">{result.m==="cB"?"Erlang B":"Erlang C"}</span></div>
                  <div className="rrow"><span className="rlabel">Trunks N</span><span className="rval">{result.N}</span></div>
                  <div className="rrow"><span className="rlabel">Max GoS</span><span className="rval">{(result.GoS*100).toFixed(2)}%</span></div>
                  <div className="rrow"><span className="rlabel">Max Traffic Capacity</span><span className="rval">{result.Amax.toFixed(4)} E</span></div>
                  <div className="rrow"><span className="rlabel">Efficiency</span><span className="rval lo">{((result.Amax/result.N)*100).toFixed(1)}%</span></div>
                </>}
              </div>}
            </>}

            {/* VISUALIZER */}
            {page==="visualizer" && <>
              <div className="pg-title">Visualizer</div>
              <div className="pg-sub">Traffic engineering curves and reference tables</div>
              <div className="tabs">
                {[{id:"erlB",label:"Erlang B"},{id:"trunks",label:"Trunks vs Traffic"},{id:"erlC",label:"Erlang C Delay"}].map(t=>(
                  <button key={t.id} className={`tab ${viz===t.id?"active":""}`} onClick={()=>setViz(t.id)}>{t.label}</button>
                ))}
              </div>
              <div className="card">
                <div className="card-title">
                  {viz==="erlB"?"Blocking Probability (%) vs Offered Traffic (Erlangs)":
                   viz==="trunks"?"Required Trunks N vs Offered Traffic A":
                   "P(delay > 0) (%) vs Offered Traffic (Erlangs)"}
                </div>
                <div className="chart-bg">
                  <ResponsiveContainer width="100%" height={340}>
                    <LineChart data={vizData.data} margin={{top:4,right:16,left:0,bottom:24}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb"/>
                      <XAxis dataKey="A"
                        label={{value:"Offered Traffic A (Erlangs)",position:"insideBottom",offset:-14,fill:"#bbb",fontSize:10}}
                        tick={{fill:"#bbb",fontSize:10,fontFamily:"Geist Mono,monospace"}}/>
                      <YAxis tick={{fill:"#bbb",fontSize:10,fontFamily:"Geist Mono,monospace"}}/>
                      <Tooltip contentStyle={{background:"#fff",border:"1px solid #e5e5e5",fontFamily:"Geist Mono,monospace",fontSize:11}} labelStyle={{color:"#111"}}/>
                      <Legend wrapperStyle={{fontFamily:"Geist Mono,monospace",fontSize:11,paddingTop:14}}/>
                      {vizData.keys.map((k,i)=>(
                        <Line key={k} type="monotone" dataKey={k} stroke={STROKES[i%STROKES.length]} strokeWidth={1.5} dot={false}/>
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="card">
                <div className="card-title">Max Traffic Capacity (Erlangs) — Erlang B Reference</div>
                <div className="scroll">
                  <div className="tblhead g4"><span>N</span><span>B = 1%</span><span>B = 2%</span><span>B = 5%</span></div>
                  {[5,10,15,20,30,50,100].map(n=>(
                    <div key={n} className="tblrow g4">
                      <span>{n}</span>
                      <span>{findMaxTrafficB(n,0.01).toFixed(3)}</span>
                      <span>{findMaxTrafficB(n,0.02).toFixed(3)}</span>
                      <span>{findMaxTrafficB(n,0.05).toFixed(3)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>}

            {/* VALIDATION */}
            {page==="validation" && <>
              <div className="pg-title">Validation</div>
              <div className="pg-sub">Algorithm correctness against reference Erlang B values</div>
              <div className="card">
                <div className="card-title">Overflow-Safe Algorithm</div>
                <div className="formula" style={{marginBottom:10}}>
                  Standard:  B(N,A) = (A^N / N!) / Σ A^k/k!  — overflows for large N<br/>
                  Solution:  inv(0) = 1,  inv(k) = 1 + (k/A)·inv(k−1),  B(N,A) = 1/inv(N)<br/>
                  Only small ratios k/A are computed — O(N), no overflow
                </div>
                <div className="formula">
                  Erlang C:  C(N,A) = N·B(N,A) / [N − A·(1−B(N,A))],   requires A &lt; N<br/>
                  Delay:     P(W&gt;t) = C(N,A) · exp[−(N−A)·t / H]
                </div>
              </div>
              <div className="card">
                <div className="card-title">Erlang B — Computed vs Reference</div>
                <div className="scroll">
                  <div className="tblhead g5"><span>Test</span><span>Reference</span><span>Computed</span><span>Error</span><span>Status</span></div>
                  {val.map((r,i)=>(
                    <div key={i} className="tblrow g5">
                      <span>{r.desc}</span>
                      <span style={{color:"#bbb"}}>{r.expected.toFixed(6)}</span>
                      <span>{r.comp}</span>
                      <span>{r.err}%</span>
                      <span className={r.pass?"pass":"fail"}>{r.pass?"PASS":"FAIL"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>}

            {/* CASE STUDY */}
            {page==="casestudy" && <>
              <div className="pg-title">Case Study</div>
              <div className="pg-sub">Erlang B vs Erlang C trunk dimensioning</div>
              <div className="scenario">
                <p>"A local exchange experiences a busy hour calling rate of <strong>1200 calls</strong> with an average holding time of <strong>3 minutes</strong>. Design a trunk group ensuring GoS ≤ <strong>1%</strong>. Compare trunks needed for Lost Calls Cleared (Erlang B) vs Lost Calls Delayed (Erlang C)."</p>
              </div>
              <div className="card">
                <div className="card-title">Offered Traffic</div>
                <div className="formula">A = λ · H = (1200 / 60) × 3 = 20 × 3 = 60 Erlangs</div>
              </div>
              <div className="card">
                <div className="card-title">Results</div>
                <div className="gcmp">
                  <div className="cmp-card A">
                    <div className="big">{cs.NB}</div>
                    <div className="big-sub">Trunks — Erlang B</div>
                    <div className="rrow"><span className="rlabel">Traffic</span><span style={{fontWeight:600}}>60 E</span></div>
                    <div className="rrow"><span className="rlabel">Target GoS</span><span style={{fontWeight:600}}>≤ 1%</span></div>
                    <div className="rrow"><span className="rlabel">Achieved blocking</span><span style={{fontWeight:600}}>{cs.gB!==null?(cs.gB*100).toFixed(4):"-"}%</span></div>
                    <div className="rrow"><span className="rlabel">E / trunk</span><span style={{color:"#aaa"}}>{(cs.A/cs.NB).toFixed(2)} E</span></div>
                    <div className="note">Blocked calls cleared immediately. Standard PSTN trunk group model.</div>
                  </div>
                  <div className="cmp-card B">
                    <div className="big">{cs.NC}</div>
                    <div className="big-sub">Trunks — Erlang C</div>
                    <div className="rrow"><span className="rlabel">Traffic</span><span style={{fontWeight:600}}>60 E</span></div>
                    <div className="rrow"><span className="rlabel">Target GoS</span><span style={{fontWeight:600}}>≤ 1%</span></div>
                    <div className="rrow"><span className="rlabel">Achieved P(delay&gt;0)</span><span style={{fontWeight:600}}>{cs.gC!==null?(cs.gC*100).toFixed(4):"-"}%</span></div>
                    <div className="rrow"><span className="rlabel">E / trunk</span><span style={{color:"#aaa"}}>{(cs.A/cs.NC).toFixed(2)} E</span></div>
                    <div className="note">Excess calls queued. Requires A &lt; N for stability. Suitable for call centers.</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <div className="card-title">Analysis</div>
                <div className="analysis">
                  Erlang B needs <strong>{cs.NB} trunks</strong>; Erlang C needs <strong>{cs.NC} trunks</strong> — a difference of <strong>{cs.NC-cs.NB} trunks</strong>.
                  Erlang C must provision for queued load and maintain A &lt; N stability, yielding a more conservative design.
                  In Erlang B, the 1% GoS is a blocking probability; in Erlang C it is a delay probability. The choice of model directly
                  affects infrastructure cost and must reflect the actual call-handling behavior of the system.
                </div>
              </div>
              <div className="card">
                <div className="card-title">Sensitivity — Trunks vs GoS (A = 60 E)</div>
                <div className="scroll">
                  <div className="tblhead gcs"><span>GoS</span><span>Erlang B (N)</span><span>Erlang C (N)</span><span>Difference</span></div>
                  {[0.005,0.01,0.02,0.05,0.10].map(g=>{
                    const nb=findTrunksB(cs.A,g), nc=findTrunksC(cs.A,g);
                    return (
                      <div key={g} className="tblrow gcs">
                        <span>{(g*100).toFixed(1)}%</span>
                        <span style={{fontWeight:600}}>{nb}</span>
                        <span style={{fontWeight:600}}>{nc}</span>
                        <span style={{color:"#999"}}>+{nc-nb}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>}

          </div>
        </div>
      </div>
    </>
  );
}