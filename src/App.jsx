import React, { useState } from 'react';
import './App.css';

// ============================================================
//  CHANGE THESE VALUES AND COMMIT TO TRIGGER A PIPELINE RUN!
// ============================================================
const HERO_BG_COLOR   = "#E6F1FB";   // hero background
const HERO_TEXT_COLOR = "#042C53";   // hero text color
const ACCENT_COLOR    = "#185FA5";   // buttons & badges
const APP_VERSION     = "1.0.0";     // bump version to track deploys
// ============================================================

const PIPELINE_STAGES = [
  { id: 1, name: "GitHub Push",  service: "GitHub Actions"  },
  { id: 2, name: "CodeCommit",   service: "AWS CodeCommit"  },
  { id: 3, name: "CodePipeline", service: "AWS CodePipeline"},
  { id: 4, name: "CodeBuild",    service: "AWS CodeBuild"   },
  { id: 5, name: "S3 Deploy",    service: "AWS S3"          },
  { id: 6, name: "CloudFront",   service: "AWS CloudFront"  },
];

const INITIAL_COMMITS = [
  { sha: "a3f9c12", msg: "feat: initial React app with CI/CD pipeline",     time: "2 min ago",  status: "success" },
  { sha: "b2e1a7f", msg: "chore: add buildspec.yml and GitHub Actions",      time: "10 min ago", status: "success" },
  { sha: "c4d0e3b", msg: "docs: update README with deployment instructions", time: "1 hr ago",   status: "success" },
];

export default function App() {
  const [heroBg,      setHeroBg]      = useState(HERO_BG_COLOR);
  const [heroTxt,     setHeroTxt]     = useState(HERO_TEXT_COLOR);
  const [accent,      setAccent]      = useState(ACCENT_COLOR);
  const [status,      setStatus]      = useState("live");
  const [activeStage, setActiveStage] = useState(6);
  const [runCount,    setRunCount]    = useState(1);
  const [buildTime,   setBuildTime]   = useState(42);
  const [commits,     setCommits]     = useState(INITIAL_COMMITS);

  const shas = ["d5f2a1c","e6b3d4a","f7c4e5b","a8d5f6c","b9e6a7d","c1f0b2e"];

  function simulateDeploy() {
    const newBg  = document.getElementById("pick-bg").value;
    const newTxt = document.getElementById("pick-txt").value;
    const newAcc = document.getElementById("pick-acc").value;

    setStatus("building");
    setActiveStage(0);

    [1, 2, 3, 4, 5, 6].forEach((stage, i) => {
      setTimeout(() => setActiveStage(stage), (i + 1) * 700);
    });

    setTimeout(() => {
      setHeroBg(newBg);
      setHeroTxt(newTxt);
      setAccent(newAcc);
      setStatus("live");
      setRunCount(c => c + 1);
      setBuildTime(38 + Math.floor(Math.random() * 20));
      setCommits(prev => [{
        sha: shas[prev.length % shas.length],
        msg: `chore: update colors → bg:${newBg} accent:${newAcc}`,
        time: "just now",
        status: "success",
      }, ...prev]);
    }, 5200);
  }

  function simulateFail() {
    setStatus("building");
    setActiveStage(0);
    setTimeout(() => setActiveStage(1), 500);
    setTimeout(() => setActiveStage(2), 1000);
    setTimeout(() => setActiveStage(3), 1600);
    setTimeout(() => {
      setStatus("failed");
      setActiveStage(-3);
      setCommits(prev => [{
        sha: shas[prev.length % shas.length],
        msg: "fix: broken build — npm test failed",
        time: "just now",
        status: "failed",
      }, ...prev]);
    }, 2400);
  }

  function stageClass(id) {
    if (status === "failed" && activeStage === -3) {
      if (id <= 2)  return "done";
      if (id === 3) return "fail";
      return "wait";
    }
    if (id < activeStage)  return "done";
    if (id === activeStage) return status === "building" ? "active" : "done";
    return "wait";
  }

  const badgeLabel = { live: "● Live", building: "⟳ Building", failed: "✕ Failed" }[status];
  const badgeClass = { live: "badge-live", building: "badge-building", failed: "badge-fail" }[status];

  return (
    <div className="app">

      {/* App Bar */}
      <header className="app-bar" style={{ borderBottom: `2px solid ${accent}` }}>
        <span className="app-bar-logo">
          my-react-app <span className="version">v{APP_VERSION}</span>
        </span>
        <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
      </header>

      <main className="container">

        {/* Hero — colors update on every simulated deploy */}
        <section
          className="hero"
          style={{ background: heroBg, color: heroTxt, borderLeftColor: accent }}
        >
          <h1>CI/CD Color Tester</h1>
          <p>
            Change a color below and click <strong>Simulate Deploy</strong> to watch the full
            GitHub → CodeCommit → CodePipeline → CodeBuild → S3 → CloudFront pipeline animate live.
            In production, a real <code>git commit &amp;&amp; git push</code> triggers the same flow automatically in ~60 seconds.
          </p>
          <div className="hero-meta" style={{ color: heroTxt, opacity: 0.7 }}>
            Hero BG: <code>{heroBg}</code> &nbsp;·&nbsp;
            Text: <code>{heroTxt}</code> &nbsp;·&nbsp;
            Accent: <code>{accent}</code>
          </div>
        </section>

        {/* Stats */}
        <div className="stats-grid">
          {[
            { label: "Pipeline runs",    value: runCount      },
            { label: "Last build (s)",   value: buildTime     },
            { label: "Branch",           value: "main"        },
            { label: "Region",           value: "ap-south-1"  },
          ].map(s => (
            <div className="stat-card" key={s.label}>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{ color: accent }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Pipeline status */}
        <section className="panel">
          <h2 className="panel-title">Pipeline status</h2>
          <div className="stages">
            {PIPELINE_STAGES.map((stage, i) => (
              <React.Fragment key={stage.id}>
                <div className="stage">
                  <div
                    className={`stage-dot stage-${stageClass(stage.id)}`}
                    style={stageClass(stage.id) === "done"
                      ? { background: accent + "22", color: accent, border: `1px solid ${accent}` }
                      : {}}
                  >
                    {stageClass(stage.id) === "done"   ? "✓" :
                     stageClass(stage.id) === "fail"   ? "✕" :
                     stageClass(stage.id) === "active" ? "…" : stage.id}
                  </div>
                  <div className="stage-name">{stage.name}</div>
                  <div className="stage-service">{stage.service}</div>
                </div>
                {i < PIPELINE_STAGES.length - 1 && (
                  <div className="stage-arrow">›</div>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* Color controls */}
        <section className="panel">
          <h2 className="panel-title">Change colors &amp; deploy</h2>
          <div className="color-grid">
            {[
              { id: "pick-bg",  label: "Hero background", defaultVal: HERO_BG_COLOR   },
              { id: "pick-txt", label: "Hero text",        defaultVal: HERO_TEXT_COLOR },
              { id: "pick-acc", label: "Accent / brand",   defaultVal: ACCENT_COLOR    },
            ].map(c => (
              <label className="color-row" key={c.id}>
                <span className="color-label">{c.label}</span>
                <input
                  type="color"
                  id={c.id}
                  defaultValue={c.defaultVal}
                  className="color-input"
                />
                <span style={{ fontSize: 12, fontFamily: "monospace", color: "#888" }}>
                  {c.defaultVal}
                </span>
              </label>
            ))}
          </div>
          <div className="btn-row">
            <button
              className="btn-primary"
              style={{ background: accent, borderColor: accent }}
              onClick={simulateDeploy}
              disabled={status === "building"}
            >
              {status === "building" ? "⟳ Deploying…" : "↗ Simulate git commit & deploy"}
            </button>
            <button
              className="btn-secondary btn-danger"
              onClick={simulateFail}
              disabled={status === "building"}
            >
              Simulate build failure
            </button>
          </div>
        </section>

        {/* Commit log */}
        <section className="panel">
          <h2 className="panel-title">Commit log</h2>
          <div className="commit-list">
            {commits.map((c, i) => (
              <div className="commit-row" key={i}>
                <span className="commit-sha">{c.sha}</span>
                <div className="commit-info">
                  <div className="commit-msg">{c.msg}</div>
                  <div className="commit-meta">
                    {c.time} &nbsp;·&nbsp; CodeBuild&nbsp;
                    <span style={{ color: c.status === "success" ? "#3B6D11" : "#A32D2D" }}>
                      {c.status === "success" ? "✓ passed" : "✕ failed"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}
