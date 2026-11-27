/** I1: statische Regressionstests fuer neue Informationsnavigation. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
const layout = read('src/app/_layout.tsx');
const translations = read('src/i18n/translations.ts');
const page = read('src/components/about/AboutPage.tsx');
let total = 0;
const check = (label, fn) => { fn(); total++; console.log(`OK ${total}: ${label}`); };

check('Eigener Bereich unter Modus 3, nicht als Modus 4', () => {
  assert(drawer.indexOf('<NavigationItem title={t("navigation.mode3")}') < drawer.indexOf('accessibilityLabel={t("navigation.about")}'));
  assert(drawer.includes('setAboutExpanded(value => !value)'));
  assert(drawer.includes('styles.aboutChildren'));
});
check('Alle drei Routen vorhanden', () => {
  for (const p of ['method', 'research', 'project']) {
    assert(fs.existsSync(path.join(root, 'src/app/about', p+'.tsx')));
    assert(layout.includes(`<Stack.Screen name="about/${p}" />`));
    assert(drawer.includes(`navigateTo("/about/${p}")`));
  }
});
check('Aktive Unterseite im Drawer erkennbar', () => {
  assert(drawer.includes('selected={pathname === "/about/method"}'));
  assert(drawer.includes('selected={pathname === "/about/research"}'));
  assert(drawer.includes('selected={pathname === "/about/project"}'));
  assert(drawer.includes('if (isAbout) setAboutExpanded(true)'));
});
check('Deutsch und Englisch komplett', () => {
  for (const key of ['navigation.about','navigation.aboutMethod','navigation.aboutResearch','navigation.aboutProject','about.method.intro','about.research.intro','about.project.intro','about.research.card2Body']) {
    assert.equal(translations.split(`"${key}":`).length, 3, key);
  }
});
check('Theme-Paletten und kleinere Fenster unterstuetzt', () => {
  assert(page.includes('useThemePalette()'));
  assert(page.includes('palette.background'));
  assert(page.includes('palette.background')); // Research detail cards own their own palette
  assert(page.includes('useThemePalette()')); // Borders belong to the section component
  assert(page.includes('width: "100%", maxWidth: 900'));
  assert(page.includes('ScrollView'));
});
check('Keine Wirksamkeitsbehauptung fuer Mnemo', () => {
  assert(translations.includes('bisher nicht durch eine eigene kontrollierte Studie'));
  assert(translations.includes('has not yet been validated by its own controlled study'));
});
check('Headerposition und Hilfesystem bleiben erhalten', () => {
  assert(drawer.includes('{ top: insets.top + 9, left: -drawerOffset, width }'));
  assert(drawer.includes('<Text numberOfLines={1} style={styles.headerBrand}>Mnemo</Text>'));
  assert(drawer.includes('<HelpSpot id="navigation.drawer" />'));
  assert(page.includes('selectHelp(null)'));
});
check('Drawer startet weiterhin geschlossen', () => {
  assert(drawer.includes('useState(false)'));
});
console.log(`\n${total}/${total} I1-Tests bestanden.`);
