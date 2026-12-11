import './globals.css';

export const metadata = {
  title: 'Secret Santa · Q-Sourcing Uganda',
  description: 'Opt in or out of the Q-Sourcing Uganda staff Secret Santa.',
  robots: { index: false, follow: false }, // staff-only: keep it out of Google
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Didact+Gothic&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
