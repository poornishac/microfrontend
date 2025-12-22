import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        {/* Favicon */}
        <link rel="icon" type="image/jpeg" href="/favicon.jpg" />
        <link rel="shortcut icon" type="image/jpeg" href="/favicon.jpg" />
        
        {/* Optional: Add other meta tags here if needed */}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

