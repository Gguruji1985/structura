# Structura

**AI-powered organizational structure analyzer.**  
Design any org chart — from a 5-person startup to a government department — and get instant AI analysis of weak points, power concentration risks, and structural vulnerabilities.

---

## What it does

You build an org chart (drag-and-drop + form). Structura sends the structure to Claude and returns:

- **Overall health score** (1–10)
- **Status** — healthy / warning / critical
- **Weak points** — each with severity level (low / medium / high / critical) and a concrete fix
- **Strengths** — what the structure does well

### What gets analyzed
- Power concentration
- Span of control (too wide or too narrow)
- Chain of command depth
- Succession gaps (single points of failure)
- Information bottlenecks
- Audit weaknesses

---

## Live demo

> Coming soon — will be deployed on Vercel.

---

## Screenshots

> Canvas view — drag nodes, scroll to zoom, Space+drag to pan  
> Node view — card grid with hierarchy levels and team badges  
> Analysis panel — AI-powered weak point report with severity colors

---

## Getting started

### Prerequisites
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### Install

```bash
git clone https://github.com/Gguruji1985/structura.git
cd structura
npm install
```

### Configure

Create a `.env` file in the root:

```env
VITE_ANTHROPIC_API_KEY=your_api_key_here
```

> **Note:** In production, never expose your API key on the frontend. Use a backend proxy. For local development/demo this is fine.

### Run

```bash
npm run dev
```

Open `http://localhost:5173`

---

## How to use

1. **Set org type and team size** in the left panel
2. **Add roles** — name, title, team/department, and who they report to
3. **Drag nodes** on the canvas to arrange the hierarchy
4. **Scroll** to zoom in/out · **Hold Space + drag** to pan
5. Click **ANALYZE →** — Claude scans the structure and returns the report
6. Switch to **⊞ NODES** view for a card-based overview of all roles

---

## Roadmap

### MVP (current)
- [x] Drag-and-drop org chart builder
- [x] Form-based role creation
- [x] Team/department badges
- [x] Canvas zoom + pan
- [x] AI weak point analysis via Claude API
- [x] Minimize/expand analysis panel
- [x] Node card view

### Next
- [ ] Export chart as PNG / PDF
- [ ] Save/load structures (localStorage)
- [ ] Real-time employee data via CSV import
- [ ] REST API connectors (BambooHR, Google Workspace)
- [ ] WebSocket alerts when weak points cross thresholds
- [ ] Government module (emergency council, citizen audit panel)
- [ ] Public transparency toggle
- [ ] Multi-user collaboration

---

## Vision

Structura started as a tool to analyze company org structures. The long-term goal is to scale it to any governance context — including government — where citizens can audit power structures and get real-time alerts when accountability mechanisms break down.

The system is designed so that **no single person can suppress a critical alert**. Red-level alerts bypass hierarchy and notify all stakeholders simultaneously.

Read more: [The design philosophy behind Structura](#) *(coming soon)*

---

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite |
| AI analysis | Claude API (claude-sonnet-4) |
| Styling | Inline CSS with design tokens |
| Font | IBM Plex Mono |
| Deploy | Vercel (planned) |

---

## Contributing

Pull requests are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

If you find a structural weak point in the code itself, that's very on-brand. Open an issue.

---

## License

MIT — see [LICENSE](./LICENSE)

---

## Author

**Aryan Jangid**  
IT student @ Istituto Statale Pitagora, Pozzuoli, Naples  
Interested in OT/ICS cybersecurity and civic tech  
GitHub: [@Gguruji1985](https://github.com/Gguruji1985)
