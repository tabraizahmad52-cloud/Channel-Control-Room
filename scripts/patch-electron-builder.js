// Build-machine patch (Linux sandbox): electron-builder normally runs the
// NSIS stub under Wine to extract the uninstaller. Wine's 32-bit loader is
// blocked by this VM's seccomp profile ("Bad system call"), so use
// electron-builder's own UninstallerReader (pure PE parsing, same code path
// it uses on macOS) instead. Idempotent; safe to run on every install.
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'node_modules', 'app-builder-lib', 'out', 'targets', 'nsis', 'NsisTarget.js');
if (!fs.existsSync(file)) { console.log('patch: electron-builder not installed yet, skipping'); process.exit(0); }
let s = fs.readFileSync(file, 'utf8');
const before = 'await (0, wine_1.execWine)(installerPath, null, [], { env: { __COMPAT_LAYER: "RunAsInvoker" } });';
const after = 'await nsisUtil_1.UninstallerReader.exec(installerPath, uninstallerPath); // patched: no Wine on this build VM';
if (s.includes(after)) { console.log('patch: already applied'); process.exit(0); }
if (!s.includes(before)) { console.error('patch: expected electron-builder code not found — check version'); process.exit(1); }
fs.writeFileSync(file, s.replace(before, after));
console.log('patch: NSIS uninstaller extraction switched from Wine to UninstallerReader');
