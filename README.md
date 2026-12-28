<div align="center">

<img src="docs/screenshots/logo.png" width="76" alt="SideCue waveform">

# SideCue

**A quiet way to coach a teammate during a live call.**

[![Try SideCue](https://img.shields.io/badge/Live_demo-Open_SideCue-72e5bf?style=for-the-badge&logo=vercel&logoColor=white)](https://sidecue-live.vercel.app/)
[![MIT](https://img.shields.io/badge/License-MIT-365675?style=for-the-badge)](LICENSE)
[![Node](https://img.shields.io/badge/Node.js-24-417e38?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Transport](https://img.shields.io/badge/Realtime-WebSockets-334155?style=for-the-badge)](#how-delivery-works)
[![Redis](https://img.shields.io/badge/Redis-Pub%2FSub-b33135?style=for-the-badge&logo=redis&logoColor=white)](#running-across-instances)

[Try the demo](https://sidecue-live.vercel.app/) · [Walkthrough](#walkthrough) · [Signal guide](#signal-guide) · [Run locally](#local-development) · [Contribute](CONTRIBUTING.md)

</div>

![A teammate sends Wrap up to the presenter during a product walkthrough](docs/screenshots/desktop.png)

## Why SideCue exists

There are ten people on a client call. Four are on your team. The presenter is halfway through a demo when the client asks about implementation. Your engineer knows the answer. How do they offer to take over without speaking over the presenter or putting an internal note in the client chat?

Open SideCue alongside the call. The engineer selects the presenter and taps **Let me speak**. The presenter sees the sender, the request and the intended recipient in one glance. They can hand over at the next natural pause.

SideCue runs in a separate browser tab or on a second device. Your team can keep using its usual meeting app. SideCue does not join the conference, capture audio, read calendars or require a bot. Everyone in the room can send and receive signals.

> [!TIP]
> Share only your presentation window. If you share the entire desktop, keep SideCue on a phone or another unshared display. A visible SideCue window can appear in a screen share.

## Try it in two minutes

1. Open the [live demo](https://sidecue-live.vercel.app/). Name a test meeting, enter your name, add two sample teammates and start the room.
2. Keep the host tab open. Copy each personal link into a different browser window. Confirm the name shown on each join screen.
3. As the host, select one teammate in the first chip and tap **Give example**. Check that only the selected guest sees the incoming cue.
4. On the other guest device, choose **Everyone** and tap **Pause**. Check the sender and recipient labels. Open **History** to compare what each person saw.
5. Select **End** on the host device. Start a new meeting for a fresh set of links.

Use sample data on the public demo. No account is required. Keep the original host tab active throughout the meeting.

## Walkthrough

### 1. Create a room

Choose a short meeting name. Add up to 30 guests. Exact duplicate names are blocked and similar names trigger a warning. Photos are optional. SideCue assigns distinct emoji to help everyone recognize the same teammate quickly.

<p align="center"><img src="docs/screenshots/setup.png" width="460" alt="New meeting form with two guests"></p>

### 2. Invite each teammate separately

The host sees one link per identity, the participant code and live status. Copy the full URL from the named row. A guest confirms their identity before entering. A second device using the same link represents the same person. Hosts can disconnect individual devices.

| Host controls | Guest confirmation |
| --- | --- |
| ![Personal links with URLs obscured and a connected device](docs/screenshots/links.png) | ![Brinda confirms the name and P01 identity](docs/screenshots/join.png) |

> [!WARNING]
> Anyone with a personal link can act as that participant and receive their available session history. Send it privately. Disconnecting a device does not invalidate the invitation. End the meeting if a link is exposed.

### 3. Choose who should see the cue

The recipient dropdown stays at the beginning of the scrolling signal row. With one guest, the other person is selected automatically. Larger meetings start on **Everyone**. Check the chip before tapping a signal, because quick signals send immediately. A green dot shows an online participant.

| Choose a recipient | Add context |
| --- | --- |
| ![Recipient dropdown listing Everyone and individual guests](docs/screenshots/recipients.png) | ![Suggested phrase above the composer](docs/screenshots/suggestions.png) |

For a specific request, type up to 180 characters. Suggestions come from a built-in phrase list. Use ↑ and ↓ to move, Enter to accept a highlighted suggestion, and Escape to dismiss it. Select **Send** when ready. Small time labels above chips show when you last used them.

### 4. Receive a cue and respond

The sender appears on the left, the cue in the center and the recipient on the right. The example below shows a teammate offering a handoff. Use the close button to dismiss the current cue. History remains available for the session.

![A Take over signal from Brinda to Jigar](docs/screenshots/handoff.png)

### 5. Keep a phone next to the call

| Quick signal | Custom note | Meeting controls | History |
| --- | --- | --- | --- |
| ![Give example on mobile](docs/screenshots/mobile-cue.png) | ![A request about timing](docs/screenshots/note.png) | ![Timer and clear switch inside the mobile menu](docs/screenshots/mobile-menu.png) | ![Time-stamped sent and received signals](docs/screenshots/history.png) |

The desktop toolbar places elapsed time, auto-clear and history together. On small screens, open **•••**. Hosts see **Links** and **End**. Guests see **Leave**. Each participant chooses **Clear in 5s** or **Keep visible** independently.

### 6. Adjust the canvas

Use the appearance button to cycle through system, light and dark modes. The two selectors below the cue control the background and its palette. Choices apply to your own screen.

![Listening screen with background and color controls](docs/screenshots/ready.png)

| Setting | Available choices |
| --- | --- |
| Background | Aurora, Particle Rays, Sliced Waves, Line Waves, Ripple Grid, Off |
| Palette | Lagoon, Iris, Sunset, Glacier, Orchid, Forest, Ember, Moonstone |
| Motion | Reduced-motion preferences start with backgrounds off. Choose Off manually on slower devices. |

## Signal guide

| Situation | Quick signals | Example |
| --- | --- | --- |
| Pace | Speed up · Slow down · Pause · Wrap up | Two minutes remain before questions. |
| Content | Go deeper · Move on · Give example · Stay on topic | A buyer asks how the feature works in practice. |
| Handoff | Let me speak · Take over | An engineer can explain the integration. |
| Judgment | Don’t commit · Great point | A proposed date needs internal confirmation. |
| Call hygiene | Stop screen · Turn on camera · Background noise · Mute yourself · Unmute yourself | The presenter is speaking while muted. |

These are visual requests. They cannot operate anyone’s camera, microphone or screen sharing.

## How delivery works

~~~mermaid
sequenceDiagram
    participant A as Guest A
    participant R as WebSocket relay
    participant H as Host browser
    participant B as Guest B
    A->>R: Join with room, slot and invitation code
    R->>H: Forward join with connection reference
    H-->>A: Confirm identity via relay
    A->>R: Send a cue for B
    R->>H: Route sender and request
    H->>H: Check presence and assign sequence and elapsed time
    H->>R: Send to recipient devices and update sender history
    R-->>B: Display incoming cue
    R-->>A: Update sent history
~~~

- **Host browser** maintains the roster, connected devices, meeting clock and the room’s in-memory history. It coordinates even guest-to-guest signals.
- **Guest browsers** receive the roster, presence updates and the events available to their identity. Rejoining with the original link can restore those events while the host is active.
- **Relay** accepts WebSockets at `/api/ws`. A single process can route locally. Multiple instances need a shared Redis Pub/Sub service.
- **Rendering** uses plain browser code for meeting actions. A React root mounts the selected WebGL background. esbuild bundles the effects at build time.

## Privacy and limits

| Question | Behavior |
| --- | --- |
| What gets saved? | The application uses live memory and Pub/Sub. It does not write a meeting database or persistent cue archive. Hosting and network providers may retain operational logs. |
| Who can see a direct cue? | The normal history UI limits events to the sender and recipients. The host browser coordinates all traffic and the relay processes payloads. There is no end-to-end encryption. |
| What does Everyone mean? | Other participants online when the cue is sent. A guest joining later does not get broadcasts they missed while offline. |
| Is delivery guaranteed? | No. A recipient can go offline during delivery. A sent status does not prove the person read the cue. |
| What ends a meeting? | End, closing the host tab or refreshing it. A suspended host browser can interrupt delivery. |
| Can I reuse a link? | While the host is active, reopen the original invitation. The browser removes the secret fragment after opening, so copying the address bar afterward is insufficient. |

For sensitive calls, review the deployment and access model first. The demo has no organization login or persistent abuse controls. See [security reporting](SECURITY.md).

## Local development

Use Node.js 24 and npm. From the repository root run

~~~sh
npm ci
npm start
~~~

Open [localhost](http://127.0.0.1:3000/). The prestart script builds the WebGL assets. The local server binds to loopback. A phone needs a reachable HTTPS deployment. No Redis account is required for a single local process.

| Command | Purpose |
| --- | --- |
| `npm run build` | Generate public/effects.js and public/effects.css from src/effects.jsx. |
| `npm start` | Build and serve the local app. |
| `npm test` | Exercise invitation handling, targeted delivery, reconnects, history, invalid links and teardown. The independent-worker test skips without Redis. |

### Running across instances

For local integration testing, run a disposable Redis instance. Use a different terminal for the test command.

~~~sh
docker run --rm -p 127.0.0.1:6379:6379 redis:7-alpine
~~~

~~~sh
REDIS_URL=redis://127.0.0.1:6379 npm test
~~~

The distributed test uses three independent processes. The included GitHub Actions workflow builds the client and runs the tests with an isolated Redis service. No production credentials are needed.

| Variable | Scope | Default |
| --- | --- | --- |
| `PORT` | Local server | 3000 |
| `REDIS_URL` | Server only | Unset uses process memory. Vercel requires a TLS URL when configured. |

### Deploy on Vercel

1. Import the repository root using the Other preset and Node.js 24. Keep Fluid compute enabled. The included vercel.json sets the build command, public output, invitation rewrites and WebSocket function duration.
2. Provision Redis with TCP Pub/Sub support and enough simultaneous connections. Place it near the application region. An HTTP REST endpoint cannot replace the Redis connection string.
3. Add `REDIS_URL` as a sensitive server environment variable with the `rediss://` scheme. Keep preview and production resources separate. Redeploy after changing variables.
4. Verify the deployment using a host and two independent browsers. Check direct delivery, Everyone, reconnect and End. Run the same smoke test after infrastructure changes.

### Troubleshooting

| Symptom | First check |
| --- | --- |
| Two people appear as one | Compare their P01 and P02 codes. Recopy the full links from different rows. |
| Guests wait indefinitely | Keep the host awake and check that all instances use the same Redis service. |
| Correct link fails after refresh | Reopen the original invitation. If the host refreshed, create a new meeting. |
| Background is blank | Run the build, check WebGL 2 support and review motion preferences. |
| Clipboard access fails | Copy the selected URL manually and include everything after the hash. |

## Project map

| Path | Responsibility |
| --- | --- |
| [public/index.html](public/index.html) | Setup, dialogs, responsive layout and theme styles |
| [public/app.js](public/app.js) | Invitations, presence, routing, signals, suggestions and session cleanup |
| [api/ws.js](api/ws.js) | WebSocket relay and Redis Pub/Sub adapter |
| [src/effects.jsx](src/effects.jsx) | React Bits component selection and palettes |
| [local.js](local.js) | Local HTTP and WebSocket entry point |
| [test](test/) | Browser-model and independent-process tests |
| [docs/screenshots](docs/screenshots/) | Local demo captures with sample participants and obscured links |

## Contributing and credits

Read the [contribution guide](CONTRIBUTING.md) and [security notes](SECURITY.md). A good first contribution includes a short meeting scenario and a test showing exactly which participant received a cue.

This repository is private. SideCue’s original code is covered by the [MIT License](LICENSE). Third-party materials retain their own terms, including [React Bits](public/reactbits-license.txt), [Lucide](public/lucide-license.txt) and [Inter](public/font-license.txt). Review those terms before redistribution.

<div align="center">

**Made with ❤️ by [IndiaNIC](https://www.indianic.com/)**

[Open SideCue](https://sidecue-live.vercel.app/) · [Back to top](#sidecue)

</div>
