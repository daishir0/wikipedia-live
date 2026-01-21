# Wikipedia Live

Real-time visualization of Wikipedia edits happening around the world on an interactive 3D globe.

![Wikipedia Live](https://img.shields.io/badge/Next.js-15-black) ![Three.js](https://img.shields.io/badge/Three.js-globe-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- **Real-time Wikipedia Edits**: Streams live edits from Wikipedia using the Recent Changes API via Server-Sent Events (SSE)
- **3D Globe Visualization**: Interactive globe powered by Three.js (react-globe.gl)
- **Color-coded Languages**:
  - Blue: English (en)
  - Red: Japanese (ja)
  - Yellow: Chinese (zh)
  - White: Other languages
  - Purple: Bot edits
- **Edit Types**: Visual indicators for new articles, major edits, and bot edits
- **Floating Titles**: Article titles drift from their geographic positions with glowing effects
- **Statistics Panel**: Real-time stats including edits per minute, human vs bot ratio, language breakdown
- **Filter Options**: Filter by language and hide bot edits

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **3D Visualization**: Three.js, react-globe.gl
- **State Management**: Zustand with Immer
- **Styling**: Tailwind CSS
- **Testing**: Playwright (E2E)
- **Data Source**: Wikipedia Recent Changes API (EventStreams)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/wikipedia-live.git
cd wikipedia-live

# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3015](http://localhost:3015) in your browser.

### Build for Production

```bash
npm run build
npm run start
```

### Run Tests

```bash
# Install Playwright browsers (first time only)
npx playwright install chromium

# Run E2E tests
npm run test:e2e
```

## Deployment

### Using systemd (Linux)

1. Copy the example service file:
   ```bash
   sudo cp wikipedia-live.service.example /etc/systemd/system/wikipedia-live.service
   ```

2. Edit the service file with your paths:
   ```bash
   sudo nano /etc/systemd/system/wikipedia-live.service
   ```

3. Enable and start the service:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable wikipedia-live
   sudo systemctl start wikipedia-live
   ```

### Using Apache as Reverse Proxy

1. Copy the example Apache config:
   ```bash
   sudo cp apache-wikipedia-live.conf.example /etc/httpd/conf.d/wikipedia-live.conf
   ```

2. Edit with your domain and SSL certificate paths

3. Restart Apache:
   ```bash
   sudo systemctl restart httpd
   ```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   └── wikipedia-stream/  # SSE endpoint for Wikipedia edits
│   ├── page.tsx               # Main page component
│   └── layout.tsx             # Root layout
├── components/
│   ├── GlobeVisualization.tsx # 3D globe with Three.js
│   ├── FloatingTitles.tsx     # Animated article titles
│   ├── UnifiedPanel.tsx       # Stats and filters panel
│   ├── MenuButton.tsx         # Toggle button for panel
│   └── EditDetailPopup.tsx    # Edit detail modal
├── hooks/
│   └── useWikipediaStream.ts  # SSE connection hook
├── lib/
│   └── store.ts               # Zustand store
└── types/
    └── index.ts               # TypeScript types
```

## How It Works

1. **SSE Stream**: The app connects to Wikipedia's EventStreams API via a Next.js API route
2. **Geolocation**: Each edit is assigned coordinates based on language (approximate geographic centers)
3. **3D Rendering**: Edits appear as light pillars on the globe with particle effects
4. **Animation**: Article titles float from their geographic positions and drift outward

## License

MIT License - feel free to use this project for your own purposes.

## Acknowledgments

- [Wikipedia](https://www.wikipedia.org/) for the open API
- [react-globe.gl](https://github.com/vasturiano/react-globe.gl) for the globe visualization
- [Three.js](https://threejs.org/) for 3D rendering
