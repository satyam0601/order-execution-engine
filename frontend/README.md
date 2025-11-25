# Order Execution Engine - Frontend

A modern React frontend for the Order Execution Engine that provides a real-time interface for submitting and tracking orders.

## Features

- **Order Submission**: Submit market orders with token pair and amount
- **Real-time Updates**: WebSocket connection for live order status updates
- **Order History**: View all submitted orders with their current status
- **Modern UI**: Clean, dark-themed interface with smooth animations
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **React 18** with TypeScript
- **WebSocket** for real-time updates
- **Nginx** as reverse proxy
- **Docker** for containerization

## Development

### Prerequisites

- Node.js 18+ (for local development)
- Docker and Docker Compose (for containerized deployment)

### Local Development

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Start the development server:
```bash
npm start
```

The app will be available at `http://localhost:3000` (development server will proxy API requests to backend).

### Production Build

Build the production-ready app:
```bash
npm run build
```

## Docker Deployment

### Build and Run with Docker Compose

From the project root directory:

```bash
# Build and start all services (backend + frontend)
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

The frontend will be available at:
- **Frontend**: `http://localhost:8080`
- **Backend API**: `http://localhost:3000`

### Build Frontend Only

```bash
cd frontend
docker build -t order-execution-frontend .
docker run -p 8080:80 order-execution-frontend
```

## Architecture

### Components

- **App.tsx**: Main application component that manages state and WebSocket connection
- **OrderForm.tsx**: Form component for submitting new orders
- **OrderList.tsx**: Component for displaying order history with real-time updates

### API Integration

The frontend communicates with the backend through:
- **REST API** (`/api/orders/execute`) for submitting orders
- **WebSocket** (`ws://localhost:3000/ws`) for receiving real-time order updates

### Nginx Configuration

Nginx serves the static React app and proxies requests:
- API requests (`/api/*`) → Backend server (`http://app:3000`)
- WebSocket connections (`/ws`) → Backend WebSocket (`http://app:3000/ws`)

## Environment Configuration

The frontend uses the following backend endpoints (configured in nginx.conf):
- Backend API: `http://app:3000` (in Docker network)
- WebSocket: `ws://app:3000/ws` (in Docker network)

For local development, the React proxy in package.json handles the routing.

## Order Status

Orders can have the following statuses:
- **Pending** 🕐: Order submitted, waiting to be processed
- **Processing** 🔄: Order is being executed
- **Completed** ✓: Order successfully executed
- **Failed** ✗: Order execution failed

## Customization

### Theming

The app uses CSS custom properties for theming. You can customize colors in `src/index.css`:

```css
:root {
  --primary: #6366f1;
  --background: #0f172a;
  --surface: #1e293b;
  /* ... more variables */
}
```

### WebSocket URL

For production deployment, update the WebSocket URL in `src/App.tsx`:

```typescript
const ws = new WebSocket('ws://your-backend-url/ws');
```

## Troubleshooting

### Cannot connect to backend
- Ensure the backend service is running on port 3000
- Check docker-compose logs: `docker-compose logs app`

### WebSocket connection fails
- Verify the WebSocket endpoint is accessible
- Check browser console for connection errors
- Ensure nginx is properly proxying WebSocket connections

### Build fails
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Verify Node.js version is 18 or higher

## License

ISC
