/**
 * Main entry page - Can be used for iframe embedding
 */

import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

export default function Home() {
  const router = useRouter();
  const [tokenData, setTokenData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Get token data from query params or postMessage
    const handleMessage = (event) => {
      // Validate origin in production
      if (event.data.type === 'JOIN_MEETING') {
        setTokenData(event.data.data);
      }
    };

    window.addEventListener('message', handleMessage);

    // Also check URL params
    if (router.query.token) {
      try {
        setTokenData(JSON.parse(decodeURIComponent(router.query.token)));
      } catch (e) {
        setError('Invalid token data');
      }
    }

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [router.query]);

  if (error) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>Error</h1>
        <p>{error}</p>
      </div>
    );
  }

  if (!tokenData) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>Agora Meeting Service</h1>
        <p>Waiting for meeting data...</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100vh' }}>
      <p>Meeting service initialized. Use the hook in your components.</p>
      <pre style={{ padding: '10px', background: '#f0f0f0', overflow: 'auto' }}>
        {JSON.stringify(tokenData, null, 2)}
      </pre>
    </div>
  );
}
