import '../index.scss';
import Head from 'next/head';
import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from 'react-query';
import { store } from 'src/redux/store';
import ErrorBoundary from 'src/components/ErrorBoundary';
import 'src/icon/icons-bundle-react';
import ThemeComponent from 'src/theme/ThemeComponent';
import { initCleverTap } from 'src/utils/analyticsClever';
import { getOrCreateGuestUUID } from 'src/utils/commonUtils';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App({ Component, pageProps }) {


  // Initialize CleverTap and guest UUID on app mount
  useEffect(() => {
    initCleverTap();
    getOrCreateGuestUUID();
  }, []);

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
      </Head>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <Provider store={store}>
            <ThemeComponent>
              <Component {...pageProps} />
            </ThemeComponent>
          </Provider>
        </QueryClientProvider>
      </ErrorBoundary>
    </>
  );
}
