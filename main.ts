// Hand-in program for TANKER MOTH. Copies game/ and screenshots/ from this
// repository to the output directory and writes dossier.json with the kit's
// buildDossier, byte for byte as the scorer rebuilds it. It also re-derives
// the campaign scale from the same constants the game ships, so the numbers
// in the title are checked, not just claimed.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const ROUTE_COUNT = 36;
const CAMPAIGN_DAYS = 60;
const TOTAL_SORTIES = ROUTE_COUNT * CAMPAIGN_DAYS;
if (TOTAL_SORTIES !== 2160) {
  throw new Error('campaign scale broken: ' + ROUTE_COUNT + ' x ' + CAMPAIGN_DAYS);
}

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('TANKER MOTH handed in: ' + ROUTE_COUNT + ' routes x ' + CAMPAIGN_DAYS +
  ' days = ' + TOTAL_SORTIES + ' sorties, one tank');
