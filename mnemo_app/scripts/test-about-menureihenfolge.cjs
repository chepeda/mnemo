/** Mnemo: Reihenfolge des Informationsbereichs im Drawer. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'src/components/navigation/MnemoDrawer.tsx'), 'utf8');
const start = source.indexOf('<View style={styles.aboutChildren}>');
assert(start >= 0, 'About-Navigation fehlt');
const end = source.indexOf('</View>', start);
assert(end > start, 'About-Navigation nicht abgeschlossen');
const about = source.slice(start,end);
const items = [
  ['aboutProject', 'project'],
  ['aboutMethod', 'method'],
  ['aboutResearch', 'research'],
];
let previous = -1;
for (const [key,route] of items) {
  const label = `title={t("navigation.${key}")}`;
  const pos = about.indexOf(label);
  assert(pos > previous, `${key} fehlt oder falsche Reihenfolge`);
  assert.equal(about.split(label).length - 1, 1, `${key} mehrfach vorhanden`);
  assert(about.includes(`selected={pathname === "/about/${route}"}`), `Markierung ${route} fehlt`);
  assert(about.includes(`onPress={() => navigateTo("/about/${route}")}`), `Ziel ${route} fehlt`);
  previous = pos;
}
assert(source.includes('left: -drawerOffset, width'), 'Header-Position muss unverändert bleiben');
assert(source.includes('const [desktopExpanded, setDesktopExpanded] = useState(false)'), 'Drawer soll geschlossen starten');
console.log('OK: Über das Projekt → Die Lernmethode → Wissenschaft & Studien');
console.log('OK: Ziele, aktive Markierung, Mnemo-Kopfzeile und Drawer-Startzustand');
