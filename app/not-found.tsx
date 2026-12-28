import { connection } from 'next/server';

export default async function NotFound() {
  await connection();
  return (
    <main className="missing">
      <h1>Page not found</h1>
      <p>
        <a href="/">Go to the game</a>
      </p>
    </main>
  );
}
