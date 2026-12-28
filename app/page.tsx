import { connection } from 'next/server';
import { GameLoader } from '@/components/game-loader';
import { GameShell } from '@/components/game-shell';

export default async function Page() {
  // The security policy in proxy.ts uses a new nonce for every visit, so the page can't be built ahead of time.
  await connection();
  return (
    <>
      <GameShell />
      <GameLoader />
    </>
  );
}
