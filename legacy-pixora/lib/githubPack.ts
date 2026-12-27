/**
 * PIXORA · GitHub Upload Pack generator
 * --------------------------------------
 * Builds a clean .zip with ONLY the 36 source files GitHub needs —
 * no node_modules (8,700+ files), no dist, no secrets.
 *
 * Why this exists: GitHub's website "Upload files" button fails with
 * "too many files" if you drag the whole project folder, because
 * node_modules contains thousands of files. This pack skips all of that.
 */

import JSZip from 'jszip';

// ---- root files (?raw inlines them as text at build time) ----
import envExampleRaw from '../../.env.example?raw';
import gitignoreRaw from '../../.gitignore?raw';
import backendGuideRaw from '../../BACKEND_GUIDE.md?raw';
import howToRunRaw from '../../HOW_TO_RUN.md?raw';
import licenseRaw from '../../LICENSE?raw';
import readmeRaw from '../../README.md?raw';
import indexHtmlRaw from '../../index.html?raw';
import packageJsonRaw from '../../package.json?raw';
import packageLockRaw from '../../package-lock.json?raw';
import tsconfigRaw from '../../tsconfig.json?raw';
import viteConfigRaw from '../../vite.config.ts?raw';

// ---- src root ----
import appRaw from '../App.tsx?raw';
import mainRaw from '../main.tsx?raw';
import indexCssRaw from '../index.css?raw';
import viteEnvRaw from '../vite-env.d.ts?raw';
import cnRaw from '../utils/cn.ts?raw';

// ---- components ----
import authModalRaw from '../components/AuthModal.tsx?raw';
import backendPanelRaw from '../components/BackendPanel.tsx?raw';
import logoRaw from '../components/Logo.tsx?raw';
import optionAFolderRaw from '../components/OptionAFolder.tsx?raw';
import uiRaw from '../components/ui.tsx?raw';

// ---- lib ----
import authRaw from './auth.tsx?raw';
import backendRaw from './backend.ts?raw';
import canvasEngineRaw from './canvasEngine.ts?raw';
import dataRaw from './data.ts?raw';
import githubPackSelfRaw from './githubPack.ts?raw';
import projectsRaw from './projects.ts?raw';

// ---- option-a (Final A folder, 10 files) ----
import oaIndexRaw from '../option-a/index.ts?raw';
import oaTypesRaw from '../option-a/types.ts?raw';
import oaEngineRaw from '../option-a/cinematic-drift.ts?raw';
import oaPresetsRaw from '../option-a/presets.ts?raw';
import oaHookRaw from '../option-a/useCinematicDrift.ts?raw';
import oaCompRaw from '../option-a/CinematicDrift.tsx?raw';
import oaCssRaw from '../option-a/drift.css?raw';
import oaDemoRaw from '../option-a/demo.html?raw';
import oaReadmeRaw from '../option-a/README.md?raw';
import oaPkgRaw from '../option-a/package.json?raw';

export interface PackFile {
  path: string;
  content: string;
}

/** Every file GitHub needs — nothing else. */
export const GITHUB_PACK_FILES: PackFile[] = [
  { path: '.env.example', content: envExampleRaw },
  { path: '.gitignore', content: gitignoreRaw },
  { path: 'BACKEND_GUIDE.md', content: backendGuideRaw },
  { path: 'HOW_TO_RUN.md', content: howToRunRaw },
  { path: 'LICENSE', content: licenseRaw },
  { path: 'README.md', content: readmeRaw },
  { path: 'index.html', content: indexHtmlRaw },
  { path: 'package.json', content: packageJsonRaw },
  { path: 'package-lock.json', content: packageLockRaw },
  { path: 'tsconfig.json', content: tsconfigRaw },
  { path: 'vite.config.ts', content: viteConfigRaw },
  { path: 'src/App.tsx', content: appRaw },
  { path: 'src/main.tsx', content: mainRaw },
  { path: 'src/index.css', content: indexCssRaw },
  { path: 'src/vite-env.d.ts', content: viteEnvRaw },
  { path: 'src/utils/cn.ts', content: cnRaw },
  { path: 'src/components/AuthModal.tsx', content: authModalRaw },
  { path: 'src/components/BackendPanel.tsx', content: backendPanelRaw },
  { path: 'src/components/Logo.tsx', content: logoRaw },
  { path: 'src/components/OptionAFolder.tsx', content: optionAFolderRaw },
  { path: 'src/components/ui.tsx', content: uiRaw },
  { path: 'src/lib/auth.tsx', content: authRaw },
  { path: 'src/lib/backend.ts', content: backendRaw },
  { path: 'src/lib/canvasEngine.ts', content: canvasEngineRaw },
  { path: 'src/lib/data.ts', content: dataRaw },
  { path: 'src/lib/githubPack.ts', content: githubPackSelfRaw },
  { path: 'src/lib/projects.ts', content: projectsRaw },
  { path: 'src/option-a/CinematicDrift.tsx', content: oaCompRaw },
  { path: 'src/option-a/README.md', content: oaReadmeRaw },
  { path: 'src/option-a/cinematic-drift.ts', content: oaEngineRaw },
  { path: 'src/option-a/demo.html', content: oaDemoRaw },
  { path: 'src/option-a/drift.css', content: oaCssRaw },
  { path: 'src/option-a/index.ts', content: oaIndexRaw },
  { path: 'src/option-a/package.json', content: oaPkgRaw },
  { path: 'src/option-a/presets.ts', content: oaPresetsRaw },
  { path: 'src/option-a/types.ts', content: oaTypesRaw },
  { path: 'src/option-a/useCinematicDrift.ts', content: oaHookRaw },
];

export const PACK_META = {
  name: 'pixora-github-pack.zip',
  folder: 'pixora',
  fileCount: GITHUB_PACK_FILES.length,
  skipped: ['node_modules/ (8,700+ files)', 'dist/', '.env (secrets)', '.git/'],
} as const;

/** Generate + download the clean GitHub-ready .zip (one file). */
export async function downloadGithubPack(): Promise<{ files: number; kb: string }> {
  const zip = new JSZip();
  const root = zip.folder(PACK_META.folder);
  if (!root) throw new Error('zip init failed');
  for (const f of GITHUB_PACK_FILES) {
    root.file(f.path, f.content);
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = PACK_META.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { files: GITHUB_PACK_FILES.length, kb: (blob.size / 1024).toFixed(0) };
}
