import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const windows = process.platform === 'win32';
const env = { ...process.env };
if (windows) {
    const jbr = join(env.ProgramFiles || 'C:\\Program Files', 'Android', 'Android Studio', 'jbr');
    if (!env.JAVA_HOME && existsSync(join(jbr, 'bin', 'java.exe'))) env.JAVA_HOME = jbr;
    const sdk = join(env.LOCALAPPDATA || '', 'Android', 'Sdk');
    if (!env.ANDROID_HOME && !env.ANDROID_SDK_ROOT && existsSync(sdk)) env.ANDROID_HOME = sdk;
}
const command = windows ? 'cmd.exe' : 'sh';
const args = windows ? ['/d', '/c', 'gradlew.bat'] : ['./gradlew'];
const result = spawnSync(command, [...args, ':app:assembleDebug', '--console=plain'], {
    env,
    cwd: 'android',
    stdio: 'inherit',
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const apk = resolve('android/app/build/outputs/apk/debug/app-debug.apk');
if (!statSync(apk).size) throw new Error('Empty APK');
console.log('Debug APK: ' + apk);
