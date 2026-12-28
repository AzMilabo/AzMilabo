#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const ASSETS_DIR = join(ROOT, "assets");
const USERNAME = process.env.GITHUB_USERNAME || "AzMilabo";
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!TOKEN) {
  console.error("Missing GITHUB_TOKEN or GH_TOKEN environment variable.");
  process.exit(1);
}

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
      commitContributionsByRepository(maxRepositories: 30) {
        repository {
          name
          nameWithOwner
          isPrivate
          primaryLanguage {
            name
            color
          }
        }
        contributions {
          totalCount
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
  }
}
`;

async function fetchStats() {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "azmilabo-profile-generator",
    },
    body: JSON.stringify({ query: QUERY, variables: { login: USERNAME } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  return json.data.user;
}

const THEMES = {
  dark: {
    cardBg: "#11161f",
    border: "#232c3a",
    grid: "#1d2633",
    text: "#e6edf3",
    subtext: "#8b949e",
    muted: "#6e7681",
    accent: "#58a6ff",
    accentBright: "#a5d6ff",
    accent2: "#3fb950",
    accent3: "#a371f7",
    pillBg: "#161d29",
    pillBorder: "#263244",
    pillText: "#c9d1d9",
    barTrack: "#1b2330",
    areaTop: "rgba(88, 166, 255, 0.30)",
    areaBottom: "rgba(88, 166, 255, 0.01)",
    nodeBg: "#161d29",
    nodeCoreBg: "#132238",
  },
  light: {
    cardBg: "#f8fafc",
    border: "#d8dee4",
    grid: "#e8edf3",
    text: "#1f2328",
    subtext: "#57606a",
    muted: "#768390",
    accent: "#0969da",
    accentBright: "#54aeff",
    accent2: "#1a7f37",
    accent3: "#8250df",
    pillBg: "#ffffff",
    pillBorder: "#d0d7de",
    pillText: "#24292f",
    barTrack: "#eaeef2",
    areaTop: "rgba(9, 105, 218, 0.20)",
    areaBottom: "rgba(9, 105, 218, 0.01)",
    nodeBg: "#ffffff",
    nodeCoreBg: "#eef6ff",
  },
};

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function fmtNum(n) {
  return new Intl.NumberFormat("en-US").format(n);
}

function renderHero(mode, chibiDataUri) {
  const t = THEMES[mode];
  const cardY = 106;
  const cardH = 212;
  const totalH = cardY + cardH + 2;

  const tags = [
    { label: "TypeScript", w: 76 },
    { label: "Next.js", w: 58 },
    { label: "Bun", w: 42 },
    { label: "Electron", w: 64 },
    { label: "Python", w: 56 },
    { label: "Go", w: 36 },
  ];

  let curX = 36;
  const pills = tags
    .map((tag) => {
      const x = curX;
      curX += tag.w + 8;
      return `
      <g>
        <rect x="${x}" y="${cardY + 156}" width="${tag.w}" height="24" rx="12" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
        <text x="${x + tag.w / 2}" y="${cardY + 172}" text-anchor="middle" font-size="11" font-weight="500" fill="${t.pillText}" class="mono">${esc(tag.label)}</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="${totalH}" viewBox="0 0 860 ${totalH}" fill="none" role="img" aria-label="AzMilabo profile header">
  <defs>
    <pattern id="dot-grid-${mode}" width="20" height="20" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="${t.grid}" />
    </pattern>
    <radialGradient id="ambient-${mode}" cx="78%" cy="62%" r="48%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${mode === "dark" ? "0.20" : "0.10"}" />
      <stop offset="55%" stop-color="${t.accent3}" stop-opacity="${mode === "dark" ? "0.07" : "0.04"}" />
      <stop offset="100%" stop-color="${t.cardBg}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="accent-line-${mode}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0" />
      <stop offset="30%" stop-color="${t.accent}" stop-opacity="0.85" />
      <stop offset="70%" stop-color="${t.accent3}" stop-opacity="0.7" />
      <stop offset="100%" stop-color="${t.accent2}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="edge-grad-${mode}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}" />
      <stop offset="100%" stop-color="${t.accent3}" />
    </linearGradient>
    <clipPath id="hero-clip-${mode}">
      <rect x="0.5" y="${cardY + 0.5}" width="859" height="${cardH - 1}" rx="14" />
    </clipPath>
  </defs>

  <style>
    .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }

    @keyframes pulseDot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.45; }
    }
    @keyframes pulseRing {
      0% { opacity: 0.7; transform: scale(1); }
      100% { opacity: 0; transform: scale(2.4); }
    }
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes flowForward {
      from { stroke-dashoffset: 117; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes flowReverse {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: 117; }
    }
    @keyframes slowSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes peekBreath {
      0%, 100% { transform: scaleY(1); }
      50% { transform: scaleY(1.018); }
    }
    @keyframes nodeFloatA {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-2.5px); }
    }
    @keyframes nodeFloatB {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(2.5px); }
    }
    @keyframes corePulse {
      0%, 100% { stroke-opacity: 0.28; }
      50% { stroke-opacity: 0.75; }
    }
    @keyframes twinkle {
      0%, 100% { opacity: 0.25; transform: scale(0.85); }
      50% { opacity: 1; transform: scale(1.15); }
    }

    .status-dot { animation: pulseDot 2.4s ease-in-out infinite; }
    .status-ring { transform-box: fill-box; transform-origin: center; animation: pulseRing 2.4s ease-out infinite; }
    .cursor { animation: blink 1.1s step-end infinite; }
    .orbit { transform-box: fill-box; transform-origin: center; animation: slowSpin 38s linear infinite; }
    .core-ring { animation: corePulse 3s ease-in-out infinite; }
    .chibi-peek { transform-origin: 704px ${cardY + 1}px; animation: peekBreath 3.8s ease-in-out infinite; }
    .flow-a { stroke-dasharray: 22 95; animation: flowForward 2.5s linear infinite; }
    .flow-b { stroke-dasharray: 22 95; animation: flowReverse 3.0s linear infinite; }
    .flow-c { stroke-dasharray: 20 97; animation: flowForward 3.4s linear infinite; }
    .flow-d { stroke-dasharray: 20 97; animation: flowReverse 2.3s linear infinite; }
    .float-a { animation: nodeFloatA 4.6s ease-in-out infinite; }
    .float-b { animation: nodeFloatB 5.2s ease-in-out infinite; }
    .star-1 { transform-box: fill-box; transform-origin: center; animation: twinkle 2.8s ease-in-out infinite; }
    .star-2 { transform-box: fill-box; transform-origin: center; animation: twinkle 3.6s ease-in-out 1.2s infinite; }
  </style>

  <!-- Main Hero Card Body (starts at y=${cardY} so chibi peeks cleanly over top border) -->
  <g clip-path="url(#hero-clip-${mode})">
    <rect x="0.5" y="${cardY + 0.5}" width="859" height="${cardH - 1}" rx="14" fill="${t.cardBg}" />
    <rect x="0" y="${cardY}" width="860" height="${cardH}" fill="url(#dot-grid-${mode})" />
    <rect x="0" y="${cardY}" width="860" height="${cardH}" fill="url(#ambient-${mode})" />
    <rect x="40" y="${cardY + 0.5}" width="780" height="1.5" fill="url(#accent-line-${mode})" />

    <!-- Left Content -->
    <g>
      <rect x="36" y="${cardY + 28}" width="178" height="24" rx="12" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
      <circle cx="51" cy="${cardY + 40}" r="3.5" fill="none" stroke="${t.accent2}" stroke-width="1.2" class="status-ring" />
      <circle cx="51" cy="${cardY + 40}" r="3.5" fill="${t.accent2}" class="status-dot" />
      <text x="64" y="${cardY + 44}" font-size="10.5" font-weight="600" letter-spacing="0.4" fill="${t.subtext}" class="mono">BUILDING AI AGENTS</text>
    </g>

    <g>
      <text x="36" y="${cardY + 96}" font-size="36" font-weight="700" letter-spacing="-0.8" fill="${t.text}" class="sans">AzMilabo</text>
      <text x="198" y="${cardY + 96}" font-size="21" font-weight="400" fill="${t.muted}" class="mono">/ gotobed</text>
      <rect x="322" y="${cardY + 75}" width="2.5" height="24" rx="1" fill="${t.accent}" class="cursor" />
    </g>

    <text x="36" y="${cardY + 128}" font-size="14" fill="${t.subtext}" class="sans">Full-stack &amp; AI agent engineer · Building Along-agent &amp; Lorelum</text>

    ${pills}

    <!-- Right Animated Agent Topology (neatly inside card below peeking mascot) -->
    <g transform="translate(520, ${cardY + 18})">
      <circle cx="170" cy="92" r="58" fill="none" stroke="${t.border}" stroke-width="1" stroke-dasharray="4 6" class="orbit" />
      <circle cx="170" cy="92" r="88" fill="none" stroke="${t.border}" stroke-width="1" stroke-opacity="0.5" />

      <path d="M 170 92 C 130 92, 114 52, 74 46" stroke="${t.border}" stroke-width="1.4" fill="none" />
      <path d="M 170 92 C 210 92, 224 48, 266 46" stroke="${t.border}" stroke-width="1.4" fill="none" />
      <path d="M 170 92 C 128 92, 112 134, 74 140" stroke="${t.border}" stroke-width="1.4" fill="none" />
      <path d="M 170 92 C 212 92, 226 136, 266 140" stroke="${t.border}" stroke-width="1.4" fill="none" />

      <path d="M 170 92 C 130 92, 114 52, 74 46" stroke="${t.accent}" stroke-width="2.1" stroke-linecap="round" fill="none" class="flow-a" />
      <path d="M 170 92 C 210 92, 224 48, 266 46" stroke="${t.accent3}" stroke-width="2.1" stroke-linecap="round" fill="none" class="flow-b" />
      <path d="M 170 92 C 128 92, 112 134, 74 140" stroke="${t.accent2}" stroke-width="2.1" stroke-linecap="round" fill="none" class="flow-c" />
      <path d="M 170 92 C 212 92, 226 136, 266 140" stroke="${t.accent}" stroke-width="2.1" stroke-linecap="round" fill="none" class="flow-d" />

      <g class="float-a">
        <rect x="28" y="32" width="64" height="28" rx="8" fill="${t.nodeBg}" stroke="${t.border}" stroke-width="1.15" />
        <circle cx="41" cy="46" r="2.8" fill="${t.accent}" />
        <text x="51" y="50" font-size="10.5" font-weight="600" fill="${t.text}" class="mono">Web</text>
      </g>

      <g class="float-b">
        <rect x="244" y="32" width="74" height="28" rx="8" fill="${t.nodeBg}" stroke="${t.border}" stroke-width="1.15" />
        <circle cx="257" cy="46" r="2.8" fill="${t.accent3}" />
        <text x="267" y="50" font-size="10.5" font-weight="600" fill="${t.text}" class="mono">Tools</text>
      </g>

      <g class="float-b">
        <rect x="16" y="126" width="88" height="28" rx="8" fill="${t.nodeBg}" stroke="${t.border}" stroke-width="1.15" />
        <circle cx="29" cy="140" r="2.8" fill="${t.accent2}" />
        <text x="39" y="144" font-size="10.5" font-weight="600" fill="${t.text}" class="mono">Memory</text>
      </g>

      <g class="float-a">
        <rect x="236" y="126" width="86" height="28" rx="8" fill="${t.nodeBg}" stroke="${t.border}" stroke-width="1.15" />
        <circle cx="249" cy="140" r="2.8" fill="${t.accent}" />
        <text x="259" y="144" font-size="10.5" font-weight="600" fill="${t.text}" class="mono">Desktop</text>
      </g>

      <g>
        <circle cx="170" cy="92" r="30" fill="${t.nodeCoreBg}" stroke="url(#edge-grad-${mode})" stroke-width="1.8" />
        <circle cx="170" cy="92" r="23" fill="none" stroke="${t.accent}" stroke-width="1.1" class="core-ring" />
        <text x="170" y="89" text-anchor="middle" font-size="10.5" font-weight="700" fill="${t.text}" class="mono">AGENT</text>
        <text x="170" y="102" text-anchor="middle" font-size="9" fill="${t.accent}" class="mono">CORE</text>
      </g>
    </g>
  </g>

  <!-- Crisp card border drawn BEFORE mascot so her hands overlap right onto the top border -->
  <rect x="0.5" y="${cardY + 0.5}" width="859" height="${cardH - 1}" rx="14" fill="none" stroke="${t.border}" stroke-width="1" />

  <!-- Subtle sparkles floating beside the peeking chibi girl -->
  <path d="M 612 44 L 614 49 L 619 51 L 614 53 L 612 58 L 610 53 L 605 51 L 610 49 Z" fill="${t.accent}" class="star-1" />
  <path d="M 792 38 L 793.5 41.5 L 797 43 L 793.5 44.5 L 792 48 L 790.5 44.5 L 787 43 L 790.5 41.5 Z" fill="${t.accent3}" class="star-2" />

  <!-- Anime Chibi Girl Peeking Over the Top Border (ledge aligned at y=${cardY}) -->
  <g class="chibi-peek">
    <image href="${chibiDataUri}" x="624" y="2" width="150" height="116" preserveAspectRatio="xMidYMid meet" />
  </g>
</svg>
`;
}

function buildMonthlySeries(weeks) {
  const byMonth = new Map();
  for (const w of weeks) {
    for (const d of w.contributionDays) {
      const ym = d.date.slice(0, 7);
      byMonth.set(ym, (byMonth.get(ym) || 0) + d.contributionCount);
    }
  }
  const months = [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12);

  const shortNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return months.map(([ym, count]) => ({
    ym,
    label: shortNames[Number(ym.slice(5, 7)) - 1],
    count,
  }));
}

function smoothPath(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(228, Math.max(120, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(228, Math.max(120, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderDashboard(mode, user) {
  const t = THEMES[mode];
  const cc = user.contributionsCollection;
  const totalContrib = cc.contributionCalendar.totalContributions;
  const totalCommits = cc.totalCommitContributions;
  const totalPRs = user.pullRequests.totalCount;
  const totalIssues = user.issues.totalCount;

  const monthly = buildMonthlySeries(cc.contributionCalendar.weeks);
  const maxMonth = Math.max(10, ...monthly.map((m) => m.count));
  const yCeiling = Math.ceil((maxMonth * 1.1) / 50) * 50;

  // Chart geometry (left column)
  const cx0 = 36;
  const cy0 = 124;
  const cw = 396;
  const ch = 104;

  const pts = monthly.map((m, idx) => {
    const x = cx0 + (cw * idx) / Math.max(1, monthly.length - 1);
    const y = cy0 + ch - (Math.min(m.count, yCeiling) / yCeiling) * ch;
    return { x, y, ...m };
  });

  const lineD = smoothPath(pts);
  const areaD = `${lineD} L ${(cx0 + cw).toFixed(1)} ${(cy0 + ch).toFixed(1)} L ${cx0.toFixed(1)} ${(cy0 + ch).toFixed(1)} Z`;
  const lastPt = pts[pts.length - 1];

  const topRepos = cc.commitContributionsByRepository
    .filter((r) => !r.repository.isPrivate && r.repository.name !== USERNAME)
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .slice(0, 5);
  const maxRepoCommits = Math.max(
    1,
    ...topRepos.map((r) => r.contributions.totalCount)
  );

  const kpis = [
    { label: "CONTRIBUTIONS (1Y)", value: fmtNum(totalContrib), color: t.accent },
    { label: "COMMITS (1Y)", value: fmtNum(totalCommits), color: t.accent2 },
    { label: "PULL REQUESTS", value: fmtNum(totalPRs), color: t.accent3 },
    { label: "ISSUES", value: fmtNum(totalIssues), color: t.text },
  ];

  const kpiSvg = kpis
    .map((k, i) => {
      const x = 36 + i * 202;
      return `
    <g>
      <text x="${x}" y="38" font-size="10.5" font-weight="600" letter-spacing="0.6" fill="${t.muted}" class="mono">${esc(k.label)}</text>
      <text x="${x}" y="66" font-size="25" font-weight="700" letter-spacing="-0.6" fill="${k.color}" class="sans">${esc(k.value)}</text>
    </g>`;
    })
    .join("");

  const gridLines = [0, 0.5, 1]
    .map((ratio) => {
      const y = cy0 + ch * ratio;
      const val = Math.round(yCeiling * (1 - ratio));
      return `
      <line x1="${cx0}" y1="${y.toFixed(1)}" x2="${cx0 + cw}" y2="${y.toFixed(1)}" stroke="${t.grid}" stroke-width="1" stroke-dasharray="${ratio === 1 ? "" : "3 4"}" />
      <text x="${cx0 + cw + 14}" y="${(y + 3.5).toFixed(1)}" font-size="9.5" fill="${t.muted}" class="mono">${val}</text>`;
    })
    .join("");

  const dataDots = pts
    .slice(0, -1)
    .filter((p) => p.count > 0)
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.2" fill="${t.accent}" stroke="${t.cardBg}" stroke-width="1" />`
    )
    .join("");

  const monthLabels = pts
    .filter((_, idx) => idx % 2 === 1 || idx === pts.length - 1)
    .map(
      (p) =>
        `<text x="${p.x.toFixed(1)}" y="${cy0 + ch + 18}" text-anchor="middle" font-size="10" fill="${t.muted}" class="mono">${esc(p.label)}</text>`
    )
    .join("");

  const repoRows = topRepos
    .map((item, idx) => {
      const y = 132 + idx * 26;
      const repoName = item.repository.name;
      const count = item.contributions.totalCount;
      const langColor = item.repository.primaryLanguage?.color || t.accent;
      const barMaxW = 312;
      const barW = Math.max(10, Math.round((count / maxRepoCommits) * barMaxW));
      return `
      <g>
        <circle cx="516" cy="${y - 4}" r="3.5" fill="${esc(langColor)}" />
        <text x="527" y="${y}" font-size="11.5" font-weight="600" fill="${t.text}" class="mono">${esc(repoName)}</text>
        <text x="824" y="${y}" text-anchor="end" font-size="11" fill="${t.subtext}" class="mono">${count} commits</text>
        <rect x="512" y="${y + 6}" width="${barMaxW}" height="5.5" rx="2.75" fill="${t.barTrack}" />
        <rect x="512" y="${y + 6}" width="${barW}" height="5.5" rx="2.75" fill="${esc(langColor)}" />
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="276" viewBox="0 0 860 276" fill="none" role="img" aria-label="AzMilabo activity dashboard">
  <defs>
    <linearGradient id="spark-fill-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.areaTop}" />
      <stop offset="100%" stop-color="${t.areaBottom}" />
    </linearGradient>
    <linearGradient id="spark-stroke-${mode}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent3}" />
      <stop offset="55%" stop-color="${t.accent}" />
      <stop offset="100%" stop-color="${t.accent2}" />
    </linearGradient>
  </defs>

  <style>
    .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }

    @keyframes pulseSweep {
      0% { stroke-dashoffset: 660; }
      100% { stroke-dashoffset: -120; }
    }
    @keyframes beacon {
      0% { opacity: 0.75; transform: scale(1); }
      100% { opacity: 0; transform: scale(2.8); }
    }

    .spark-pulse {
      stroke-dasharray: 48 732;
      animation: pulseSweep 3.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    .beacon {
      transform-box: fill-box;
      transform-origin: center;
      animation: beacon 2.2s ease-out infinite;
    }
  </style>

  <rect x="0.5" y="0.5" width="859" height="275" rx="14" fill="${t.cardBg}" stroke="${t.border}" stroke-width="1" />

  <!-- Top KPI strip -->
  ${kpiSvg}
  <line x1="24" y1="84" x2="836" y2="84" stroke="${t.border}" stroke-width="1" />

  <!-- Column divider -->
  <line x1="490" y1="98" x2="490" y2="256" stroke="${t.border}" stroke-width="1" />

  <!-- Left: 12-month Activity Curve -->
  <text x="36" y="108" font-size="11" font-weight="600" letter-spacing="0.6" fill="${t.subtext}" class="mono">MONTHLY ACTIVITY · LAST 12M</text>
  ${gridLines}
  <path d="${areaD}" fill="url(#spark-fill-${mode})" />
  <path d="${lineD}" fill="none" stroke="url(#spark-stroke-${mode})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
  <path d="${lineD}" fill="none" stroke="${t.accentBright}" stroke-width="2.8" stroke-linecap="round" class="spark-pulse" />
  ${dataDots}
  <circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="4" fill="none" stroke="${t.accent2}" stroke-width="1.5" class="beacon" />
  <circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="4" fill="${t.accent2}" stroke="${t.cardBg}" stroke-width="1.5" />
  ${monthLabels}

  <!-- Right: Active Repositories -->
  <text x="512" y="108" font-size="11" font-weight="600" letter-spacing="0.6" fill="${t.subtext}" class="mono">TOP REPOSITORIES · COMMITS</text>
  ${repoRows}
</svg>
`;
}

async function main() {
  const user = await fetchStats();
  mkdirSync(ASSETS_DIR, { recursive: true });
  const chibiB64 = readFileSync(join(ASSETS_DIR, "chibi.png")).toString("base64");
  const chibiDataUri = `data:image/png;base64,${chibiB64}`;

  for (const mode of ["dark", "light"]) {
    writeFileSync(
      join(ASSETS_DIR, `hero-${mode}.svg`),
      renderHero(mode, chibiDataUri),
      "utf8"
    );
    writeFileSync(
      join(ASSETS_DIR, `dashboard-${mode}.svg`),
      renderDashboard(mode, user),
      "utf8"
    );
  }

  console.log(
    `Generated custom SVGs for ${USERNAME}: ${user.contributionsCollection.contributionCalendar.totalContributions} contributions.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
