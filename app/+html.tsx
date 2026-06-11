import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Web-only HTML shell injected by Expo Router's static renderer.
 * Only rendered at build time — never on native platforms.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        <title>GoalGuess — 2026 FIFA World Cup Predictor</title>
        <meta
          name="description"
          content="Predict match scores, compete in leagues and follow the 2026 FIFA World Cup across USA, Canada & Mexico."
        />

        {/* Open Graph */}
        <meta property="og:title" content="GoalGuess — 2026 World Cup Predictor" />
        <meta
          property="og:description"
          content="Predict scores, join friend leagues and compete across all 104 matches of the 2026 FIFA World Cup."
        />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/assets/icon.png" />

        {/* Twitter / X card */}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="GoalGuess — 2026 World Cup Predictor" />
        <meta
          name="twitter:description"
          content="Predict scores, join friend leagues and compete during the 2026 FIFA World Cup."
        />

        {/* PWA */}
        <meta name="theme-color" content="#1A56DB" />
        <meta name="application-name" content="GoalGuess" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="GoalGuess" />
        <link rel="apple-touch-icon" href="/assets/icon.png" />

        {/*
          Expo Router resets ScrollView styles on web to avoid double-scrollbars.
          This must be rendered inside <head>.
        */}
        <ScrollViewStyleReset />

        <style
          dangerouslySetInnerHTML={{
            __html: `
              /* Full-height root so Expo Router fills the viewport */
              html, body, #root { height: 100%; }
              /* Prevent body scrolling — Expo Router's ScrollViews handle it */
              body { overflow: hidden; }
              /* Smooth font rendering */
              body { -webkit-font-smoothing: antialiased; }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
