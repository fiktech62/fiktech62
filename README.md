# SESEMAT BioTrack Copilot

A competition-ready web app prototype for **biometric student attendance**.
It helps schools:

- Register students with biometric identity records (Face ID, fingerprint, palm scan).
- Mark attendance through biometric scan simulation.
- Analyze attendance in real time (class averages, at-risk learners, performance levels).
- Generate recommendations through an integrated **BioTrack Copilot** assistant.

## Why this project matters

This prototype is built for education innovation competitions such as **SESEMAT**, where practical STEM solutions are needed for real school challenges:

- reduce proxy attendance fraud,
- identify absenteeism early,
- provide data-driven interventions for teachers and school leaders.

## Features

1. **Student Enrollment Module**
   - Add learner name, class, biometric type, and biometric code.
2. **Biometric Attendance Scanner**
   - Scan code and mark student attendance for specific sessions.
3. **Attendance Analytics Dashboard**
   - Student totals, scan totals, average attendance, top performers.
   - Class bar chart and at-risk student list.
4. **BioTrack Copilot**
   - Responds to prompts like:
     - "Who is at risk?"
     - "How can we improve attendance?"
     - "Give competition pitch points"
5. **Demo Seed Data**
   - One-click mock dataset for live demonstrations.
6. **Offline-first Storage**
   - Uses browser `localStorage` to persist data.

## Run locally

Because this is a static web app, you can open `index.html` directly in a browser.

Or run a simple local server:

```bash
python3 -m http.server 8080
```

Then open: `http://localhost:8080`

## Future upgrades

- real biometric SDK integration,
- parent SMS/WhatsApp alerts,
- teacher role accounts and secure authentication,
- exportable PDF attendance reports,
- ML-based absenteeism risk forecasting.
