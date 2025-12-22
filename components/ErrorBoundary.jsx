import React from 'react';
import { Box, Typography, Button, CircularProgress } from '@mui/material';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });

    // Redirect to the meeting page by default unless explicitly disabled
    // Only show error screen if NEXT_PUBLIC_DISABLE_ERROR_SCREEN is set to 'false'
    const shouldDisableErrorScreen = process.env.NEXT_PUBLIC_DISABLE_ERROR_SCREEN !== 'false';
    
    if (shouldDisableErrorScreen) {
      this.redirectToMeetingPage();
    }
  }

  redirectToMeetingPage = () => {
    try {
      // Get current URL path and query params
      const currentPath = window.location.pathname;
      const queryParams = window.location.search;
      
      // Check if we're already on a meeting page
      if (currentPath.includes('/join-meeting/')) {
        // Extract discussionId from path
        const pathParts = currentPath.split('/join-meeting/');
        if (pathParts.length > 1) {
          const discussionId = pathParts[1];
          // Redirect to the same meeting page (this will reload and potentially fix the issue)
          const redirectUrl = `/join-meeting/${discussionId}${queryParams}`;
          console.log('Redirecting to:', redirectUrl);
          window.location.href = redirectUrl;
        } else {
          // Fallback to home page if we can't extract discussionId
          window.location.href = '/';
        }
      } else {
        // If not on a meeting page, redirect to home
        window.location.href = '/';
      }
    } catch (redirectError) {
      console.error('Error during redirect:', redirectError);
      // Last resort: reload the page
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      // Only show error screen if NEXT_PUBLIC_DISABLE_ERROR_SCREEN is explicitly set to 'false'
      // Default behavior is to redirect (error screen disabled)
      const shouldShowErrorScreen = process.env.NEXT_PUBLIC_DISABLE_ERROR_SCREEN === 'false';
      
      if (shouldShowErrorScreen) {
        return (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '100vh',
              padding: '20px',
              backgroundColor: '#f5f5f5',
            }}
          >
            <Typography variant="h4" gutterBottom color="error">
              Something went wrong
            </Typography>
            <Typography variant="body1" sx={{ marginBottom: '20px', color: '#666' }}>
              {this.state.error && this.state.error.toString()}
            </Typography>
            {this.state.errorInfo && (
              <Box
                sx={{
                  maxWidth: '800px',
                  maxHeight: '400px',
                  overflow: 'auto',
                  backgroundColor: '#fff',
                  padding: '20px',
                  borderRadius: '4px',
                  marginBottom: '20px',
                }}
              >
                <Typography variant="body2" component="pre" sx={{ fontSize: '12px' }}>
                  {this.state.errorInfo.componentStack}
                </Typography>
              </Box>
            )}
            <Button
              variant="contained"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </Button>
          </Box>
        );
      }

      // Default: show a simple loading state while redirecting
      return (
        <Box sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999
      }}>
          <CircularProgress color="primary" />
          <Typography variant="h5" sx={{ color: '#FFF', marginTop: '20px', textAlign: 'center' }}>
              Trying to reconnect...
          </Typography>
      </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

