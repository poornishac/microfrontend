# Agora Video Conferencing Microfrontend

A modern, production-ready microfrontend for real-time video conferencing built with Next.js and Agora SDK. This project provides a complete video meeting solution with features like screen sharing, chat, participant management, and more.

## 🚀 Features

- **Real-time Video/Audio Conferencing** - High-quality video and audio communication using Agora RTC SDK
- **Screen Sharing** - Share your screen with audio capture support
- **Live Chat** - Real-time messaging during meetings
- **Participant Management** - View and manage meeting participants
- **Role-based Access** - Support for Moderator, Presenter, and Audience roles
- **Hand Raising** - Request to speak feature
- **Recording Status** - Real-time recording indicators
- **Responsive Design** - Works seamlessly on desktop and mobile devices
- **Network Quality Monitoring** - Real-time network quality indicators
- **Error Handling** - Robust error boundaries and recovery mechanisms

## 🛠️ Tech Stack

- **Framework**: Next.js 13.3.2
- **UI Library**: Material-UI (MUI) 5.12.2
- **State Management**: Redux Toolkit
- **Video SDK**: Agora RTC SDK NG 4.23.0
- **Messaging**: Agora RTM 2.2.2
- **Styling**: SCSS, Tailwind CSS, Emotion
- **HTTP Client**: Axios
- **Animations**: React Spring

## 📋 Prerequisites

- Node.js 16.x or higher
- npm or yarn
- Agora account with App ID and tokens

## 🔧 Installation

1. Clone the repository:
```bash
git clone https://github.com/poornishac/agora-microfrontend.git
cd agora-microfrontend
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_AGORA_APP_ID=your_agora_app_id
NEXT_PUBLIC_ENV_SERVER=development
NEXT_PUBLIC_UNLOCK_FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_DISABLE_ERROR_SCREEN=false

# Optional: Cookie domain for cross-subdomain access (e.g., .example.com)
# NEXT_PUBLIC_COOKIE_DOMAIN=.example.com

# Optional: Allowed origins for postMessage (comma-separated)
# NEXT_PUBLIC_ALLOWED_ORIGINS=localhost,example.com

# Optional: API endpoint for backend services
# NEXT_PUBLIC_API_ENDPOINT=https://api.example.com

# Optional: Development token (only used in development mode)
# NEXT_PUBLIC_DEV_TOKEN=your_dev_token_here
```

4. Run the development server:
```bash
npm run dev
# or
yarn dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
├── atoms/              # Reusable UI atoms/components
│   ├── Accordion/
│   └── Agora/
│       ├── Alert/
│       ├── Avatar/
│       └── Modal/
├── components/         # Feature components
│   ├── common/         # Shared components
│   ├── JoinMeeting/    # Meeting room components
│   └── ProfileEdit/    # Profile editing components
├── constants/          # Application constants
│   └── apiEndpoints/  # API endpoint definitions
├── containers/        # Container components
├── features/           # Feature-specific modules
│   └── OTP/           # OTP verification
├── hooks/             # Custom React hooks
│   ├── useAgoraMeeting.js
│   ├── authHooks.js
│   └── layoutHooks.js
├── pages/             # Next.js pages
│   ├── join-meeting/  # Meeting room page
│   └── api/           # API routes
├── redux/             # Redux store and slices
│   └── slices/
├── services/          # API and business logic services
│   └── agora/         # Agora service layer
├── theme/             # MUI theme configuration
├── utils/             # Utility functions
└── public/            # Static assets
```

## 🔑 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_AGORA_APP_ID` | Agora App ID | Yes |
| `NEXT_PUBLIC_ENV_SERVER` | Environment (development/production) | Yes |
| `NEXT_PUBLIC_UNLOCK_FRONTEND_URL` | Frontend URL for redirects | Yes |
| `NEXT_PUBLIC_DISABLE_ERROR_SCREEN` | Disable error screen (true/false) | No |
| `NEXT_PUBLIC_COOKIE_DOMAIN` | Cookie domain (e.g., `.example.com` for subdomain access) | No |
| `NEXT_PUBLIC_ALLOWED_ORIGINS` | Comma-separated list of allowed origins for postMessage | No |
| `NEXT_PUBLIC_API_ENDPOINT` | API endpoint URL for backend services | No |
| `NEXT_PUBLIC_STAGE_DOMAIN` | Domain identifier for staging environment | No |

## 🎯 Usage

### Joining a Meeting

Navigate to `/join-meeting/[discussionId]` with the following query parameters:

- `discussionId` (path parameter) - The meeting/session ID
- `tk` (optional) - Authentication token
- `sessionTitle` (optional) - Session title
- `sessionHost` (optional) - Session host name

Example:
```
http://localhost:3000/join-meeting/123?sessionTitle=Team%20Meeting&sessionHost=John%20Doe
```

### Using the Agora Service Hook

```javascript
import { useAgoraMeeting } from '@/hooks/useAgoraMeeting';
import { useDispatch } from 'react-redux';

function MeetingComponent() {
  const dispatch = useDispatch();
  const tokenData = {
    channel: 'channel-name',
    rtc_token: 'rtc-token',
    rtm_token: 'rtm-token',
    signed_user: 12345,
    username: 'John Doe'
  };

  const {
    service,
    users,
    connectionState,
    error,
    loading
  } = useAgoraMeeting(tokenData, dispatch);

  // Use the service methods
  const toggleVideo = async () => {
    await service?.toggleVideo(true);
  };

  return (
    // Your component JSX
  );
}
```

## 🏗️ Architecture

### Service Layer

The project uses a modular service architecture:

- **AgoraMeetingService** - Main facade service coordinating all Agora services
- **AgoraRTCService** - Handles RTC (Real-Time Communication) operations
- **AgoraRTMService** - Handles RTM (Real-Time Messaging) operations
- **AgoraUserService** - Manages user state and metadata
- **AgoraMediaService** - Handles media tracks (video/audio/screen)
- **AgoraEventService** - Manages event handlers and callbacks
- **AgoraMessageService** - Handles chat and messaging

### State Management

Redux Toolkit is used for global state management with the following slices:

- `agoraDiscussionSlice` - Manages meeting state, users, messages, layout, etc.

### Component Architecture

- **Atoms** - Smallest reusable components (buttons, inputs, etc.)
- **Components** - Feature-specific components
- **Containers** - Higher-order components with business logic
- **Pages** - Next.js page components

## 🧪 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run analyze` - Analyze bundle size

### Code Style

The project uses:
- ESLint for code linting
- Prettier (recommended) for code formatting
- Material-UI design system

## 📦 Building for Production

```bash
npm run build
npm run start
```

## 🔒 Security Considerations

- Never commit `.env.local` files
- Use secure token generation for Agora tokens
- Implement proper CORS policies
- Validate all user inputs
- Use HTTPS in production

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request


## 🙏 Acknowledgments

- [Agora.io](https://www.agora.io/) for the excellent SDK
- [Next.js](https://nextjs.org/) for the amazing framework
- [Material-UI](https://mui.com/) for the UI components

## 📧 Contact

Poornisha Chandrasekaran - [poornishachandrasekar@gmail.com](mailto:poornishachandrasekar@gmail.com)

Project Link: [https://github.com/poornishac/agora-microfrontend](https://github.com/poornishac/agora-microfrontend)
