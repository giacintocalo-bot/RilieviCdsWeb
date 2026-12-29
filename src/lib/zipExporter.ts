import JSZip from 'jszip';
import { ANDROID_SOURCE_FILES } from './androidProjectFiles';
import { downloadBlob } from './pdfGenerator';

const ANDROID_ICON_ASSETS: Array<{ url: string; zipPath: string }> = [
  { url: '/android-icons/ic_launcher_foreground.png', zipPath: 'app/src/main/res/drawable-nodpi/ic_launcher_foreground.png' },
  { url: '/android-icons/ic_launcher_mdpi.png', zipPath: 'app/src/main/res/mipmap-mdpi/ic_launcher.png' },
  { url: '/android-icons/ic_launcher_hdpi.png', zipPath: 'app/src/main/res/mipmap-hdpi/ic_launcher.png' },
  { url: '/android-icons/ic_launcher_xhdpi.png', zipPath: 'app/src/main/res/mipmap-xhdpi/ic_launcher.png' },
  { url: '/android-icons/ic_launcher_xxhdpi.png', zipPath: 'app/src/main/res/mipmap-xxhdpi/ic_launcher.png' },
  { url: '/android-icons/ic_launcher_xxxhdpi.png', zipPath: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png' },
  { url: '/android-icons/ic_launcher_round_mdpi.png', zipPath: 'app/src/main/res/mipmap-mdpi/ic_launcher_round.png' },
  { url: '/android-icons/ic_launcher_round_hdpi.png', zipPath: 'app/src/main/res/mipmap-hdpi/ic_launcher_round.png' },
  { url: '/android-icons/ic_launcher_round_xhdpi.png', zipPath: 'app/src/main/res/mipmap-xhdpi/ic_launcher_round.png' },
  { url: '/android-icons/ic_launcher_round_xxhdpi.png', zipPath: 'app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png' },
  { url: '/android-icons/ic_launcher_round_xxxhdpi.png', zipPath: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png' },
];

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('RilievoCdS');
  if (!root) throw new Error('Impossibile creare archivio ZIP');

  for (const f of ANDROID_SOURCE_FILES) {
    root.file(f.path, f.content);
  }

  // Include le icone launcher personalizzate (square, round e adaptive foreground)
  const iconEntries = await Promise.all(
    ANDROID_ICON_ASSETS.map(async (asset) => {
      const res = await fetch(asset.url);
      if (!res.ok) {
        throw new Error(`Impossibile includere l'icona Android (${asset.url})`);
      }
      const buf = await res.arrayBuffer();
      return { zipPath: asset.zipPath, buf };
    })
  );

  for (const entry of iconEntries) {
    root.file(entry.zipPath, entry.buf);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, 'RilievoCdS_Android_Kotlin_Compose.zip');
}
