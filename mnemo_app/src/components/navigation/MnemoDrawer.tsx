import { isPhoneLayout } from "../../utils/phoneLayout";
import { useThemedStyles } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { type PropsWithChildren, type ReactNode, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useI18n } from "../../i18n";
import { useAppSettings } from "../../context/AppSettingsContext";
import HelpSpot from "../help/HelpSpot";
import { useHelp } from "../../context/HelpContext";
import { MODE1_DRAWER_TREE, drawerExpandedForSubtype, drawerPathForMajorRoute, drawerPathForSubtype, type MajorDrawerRoute, type Mode1DrawerNode } from "../../config/mode1DrawerTree";
import { listTrainerRoute, recallDrawerMode, resolveRecallMode, trainingDrawerAncestors, trainingDrawerRoot, type RecallRouteMode, type TrainingDrawerDestination, type TrainingRoute } from "../../config/trainingNavigation";
import { TrainingExitGuardContext } from "../training/useTrainingExit";
import { useMode1DrawerNavigation } from "../../context/Mode1DrawerNavigationContext";

// Auf breiten Fenstern bleibt der Drawer neben der Seite stehen.
// Auf schmalen Fenstern öffnet er sich über dem Inhalt.
const DESKTOP_BREAKPOINT = 820;
const DRAWER_WIDTH = 274;

type NavigationItemProps = {
  title: string;
  symbol: ReactNode;
  expanded?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
};

function NavigationItem({
  title,
  symbol,
  expanded,
  selected = false,
  disabled = false,
  onPress,
}: NavigationItemProps) {
  const styles = useThemedStyles(baseStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected, disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.navigationItem,
        selected && styles.navigationItemSelected,
        pressed && !disabled && styles.navigationItemPressed,
        disabled && styles.navigationItemDisabled,
      ]}
    >
      {typeof symbol === "string" ? <Text style={styles.navigationSymbol}>{symbol}</Text>
        : <View style={styles.navigationIcon}>{symbol}</View>}
      <Text style={[styles.navigationText, expanded !== undefined && styles.navigationFolderLabel, selected && styles.navigationTextSelected]}>
        {title}
      </Text>
      {expanded !== undefined && <View style={styles.treeChevron}>
        <View style={[styles.treeChevronMark, expanded && styles.treeChevronExpanded, selected && styles.treeChevronActive]} />
      </View>}
    </Pressable>
  );
}

function DrawerTreeRow({ title, depth, selected, inActivePath = false, expanded, onPress, accessibilityLabel }: {
  title: string;
  depth: number;
  selected: boolean;
  inActivePath?: boolean;
  expanded?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const phone = isPhoneLayout(useWindowDimensions());
  const styles = useThemedStyles(baseStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ selected, expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.treeItem,
        { paddingLeft: 9 + depth * 13 },
        phone && { minHeight: 44, paddingLeft: 8 + depth * 10 },
        selected && styles.treeItemSelected,
        pressed && styles.navigationItemPressed,
      ]}
    >
      <View style={styles.treeChevron}>
        {expanded !== undefined && (
          <View
            style={[
              styles.treeChevronMark,
              expanded && styles.treeChevronExpanded,
              inActivePath && styles.treeChevronActive,
            ]}
          />
        )}
      </View>
      <Text
        numberOfLines={phone ? undefined : 1}
        style={[styles.treeText, depth === 0 && styles.treeRootText, depth === 1 && styles.treeBranchText, selected && styles.treeSelectedText, inActivePath && styles.treeActiveText]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

type TreeNodeProps = {
  node: Mode1DrawerNode;
  depth: number;
  expanded: Readonly<Record<string, boolean>>;
  activePath: readonly string[];
  selectedSubtype: string;
  selectedMajorRoute: MajorDrawerRoute | null;
  majorSystemEnabled: boolean;
  onToggle: (id: string) => void;
  onSelect: (node: Mode1DrawerNode) => void;
  titleFor: (node: Mode1DrawerNode) => string;
};

function DrawerTreeNode({
  node, depth, expanded, activePath, selectedSubtype, selectedMajorRoute, majorSystemEnabled, onToggle, onSelect, titleFor,
}: TreeNodeProps) {
  const isFolder = Boolean(node.children?.length);
  const isExpanded = Boolean(expanded[node.id]);
  const selected = node.route
    ? node.route === selectedMajorRoute
    : Boolean(node.subtype && node.subtype === selectedSubtype);
  const inActivePath = activePath.includes(node.id);
  const title = titleFor(node);

  return (
    <View>
      <DrawerTreeRow title={title} depth={depth} selected={selected} inActivePath={inActivePath}
        expanded={isFolder ? isExpanded : undefined} onPress={() => isFolder ? onToggle(node.id) : onSelect(node)} />
      {isFolder && isExpanded && node.children?.filter(child => !child.requiresMajorSystem || majorSystemEnabled).map(child => (
        <DrawerTreeNode
          key={child.id}
          node={child}
          depth={depth + 1}
          expanded={expanded}
          activePath={activePath}
          selectedSubtype={selectedSubtype}
          selectedMajorRoute={selectedMajorRoute}
          majorSystemEnabled={majorSystemEnabled}
          onToggle={onToggle}
          onSelect={onSelect}
          titleFor={titleFor}
        />
      ))}
    </View>
  );
}

function TrainingDrawerNode({ node, depth, pathname, mode = "general", open, onToggle, onSelect }: {
  node: TrainingDrawerDestination;
  depth: number;
  pathname: string;
  mode?: RecallRouteMode;
  open: readonly string[];
  onToggle: (id: string) => void;
  onSelect: (route: TrainingRoute, mode?: RecallRouteMode) => void;
}) {
  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  const opened = open.includes(node.id);
  const selected = pathname === node.route && (node.mode === undefined || node.mode === recallDrawerMode(mode));
  const parent = trainingDrawerAncestors(pathname).includes(node.id);
  const title = t(node.title);

  const root = depth < 0;
  const folder = Boolean(node.children?.length);
  const onPress = () => {
    if (folder) onToggle(node.id);
    else if (node.route) onSelect(node.route, node.mode);
  };
  const items = folder && opened && node.children?.map(child => <TrainingDrawerNode key={child.id} node={child}
    depth={depth + 1} pathname={pathname} mode={mode} open={open} onToggle={onToggle} onSelect={onSelect} />);

  return <View>
    {root ? <NavigationItem title={title} selected={selected || parent} expanded={opened} onPress={onPress}
      symbol={<View style={styles.dumbbell}>
        <View style={[styles.dumbbellShaft, { backgroundColor: styles.navigationSymbol.color }]} />
        {[2, 12].map(top => <View key={top} style={[styles.dumbbellPlate,
          { top, backgroundColor: styles.navigationSymbol.color }]} />)}
      </View>} />
      : <DrawerTreeRow title={title} depth={depth} selected={folder ? selected && !opened : selected}
        inActivePath={parent || (folder && selected)} expanded={folder ? opened : undefined} onPress={onPress} />}
    {root && items ? <View style={styles.treeRoot}>{items}</View> : items}
  </View>;
}

export default function MnemoDrawer({ children }: PropsWithChildren) {
  const router = useRouter();
  const pathname = usePathname();
  const recallMode = resolveRecallMode(useGlobalSearchParams().mode);
  const { t } = useI18n();
  const { settings, isLoaded: settingsLoaded } = useAppSettings();
  const styles = useThemedStyles(baseStyles);
  const { selectedHelpId, selectHelp } = useHelp();
  const { active, requestList } = useMode1DrawerNavigation();
  const viewport = useWindowDimensions();
  const compactPhone = isPhoneLayout(viewport);
  const { width } = viewport;
  const insets = useSafeAreaInsets();
  const isDesktop = width >= DESKTOP_BREAKPOINT && !compactPhone;
  const [desktopExpanded, setDesktopExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const trainingExitGuard = useRef<((navigate?: () => void) => void) | null>(null);
  const [trainingOpen, setTrainingOpen] = useState(() => trainingDrawerAncestors(pathname));
  const [aboutExpanded, setAboutExpanded] = useState(() => pathname.startsWith("/about/"));
  // Navigation links und Markenname sind voneinander entkoppelt.
  const drawerOffset = isDesktop && desktopExpanded ? DRAWER_WIDTH : 0;
  const mainWidth = width - drawerOffset;
  const narrowHeader = mainWidth < 520;
  // Die Position wird wie bei GESCHLOSSENEM Drawer aus der gesamten
  // Fensterbreite berechnet. Das Umschalten des Drawers veraendert sie nicht.
  const brandOutside = isDesktop && width >= 1200;
  const selectedMajorRoute: MajorDrawerRoute | null = pathname === "/major/assignment" || pathname === "/major/list"
    ? pathname : null;
  const isMode1 = pathname === "/" || selectedMajorRoute !== null;
  const activePath = selectedMajorRoute
    ? drawerPathForMajorRoute(selectedMajorRoute)
    : drawerPathForSubtype(active.subtype);
  const activeListKey = `${active.listType}:${active.subtype}`;
  // Einstellungs- und Infoseiten duerfen den aufgeklappten Pfad nicht veraendern.
  const selectedDestinationKey = selectedMajorRoute ?? (pathname === "/" ? activeListKey : null);
  const previousSelectionKey = useRef<string | null>(selectedDestinationKey);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(
    () => drawerExpandedForSubtype(active.subtype)
  );

  useEffect(() => {
    if (!selectedDestinationKey || previousSelectionKey.current === selectedDestinationKey) return;
    previousSelectionKey.current = selectedDestinationKey;
    const path = selectedMajorRoute
      ? drawerPathForMajorRoute(selectedMajorRoute)
      : drawerPathForSubtype(active.subtype);
    setExpanded(Object.fromEntries(path.map(id => [id, true])));
  }, [selectedDestinationKey, selectedMajorRoute, active.subtype]);

  useEffect(() => {
    const parents = trainingDrawerAncestors(pathname);
    if (parents.length) setTrainingOpen(current => [...new Set([...current, ...parents])]);
  }, [pathname]);

  const toggleTrainingBranch = (route: string) => {
    setTrainingOpen(current => current.includes(route) ? current.filter(branch => branch !== route) : [...current, route]);
  };

  const toggleBranch = (id: string) => {
    setExpanded(current => ({ ...current, [id]: !current[id] }));
  };

  const titleFor = (node: Mode1DrawerNode): string => {
    if (node.label === "IT" || node.label === "Bash" || node.label === "Git Bash" || node.label === "Python" || node.label === "0 – 100") {
      return node.label;
    }
    return t(node.label);
  };

  // Beim Wechsel zwischen Browserfenster- und Handybreite kein Overlay behalten.
  useEffect(() => {
    setMobileOpen(false);
  }, [isDesktop]);

  // Das Android-Zurücksignal schließt zuerst das geöffnete Seitenmenü.
  useEffect(() => {
    if (Platform.OS !== "android" || isDesktop || !mobileOpen) return;

    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      setMobileOpen(false);
      return true;
    });

    return () => listener.remove();
  }, [isDesktop, mobileOpen]);

  const isTraining = pathname === "/training" || pathname.startsWith("/training/");
  const isSettings = pathname === "/settings";
  const isAbout = pathname.startsWith("/about/");
  const pageTitle = compactPhone && (isMode1 || isTraining)
    ? t(isTraining ? "navigation.mode3" : "navigation.mode1").split(" · ")[0]
    : isSettings
    ? t("navigation.settings")
    : isTraining ? t("navigation.mode3")
    : pathname === "/about/method" ? t("navigation.aboutMethod")
    : pathname === "/about/research" ? t("navigation.aboutResearch")
    : pathname === "/about/project" ? t("navigation.aboutProject")
    : t("navigation.mode1");

  // Unterseiten bleiben erkennbar, auch bei direktem Aufruf einer URL.
  useEffect(() => {
    if (isAbout) setAboutExpanded(true);
  }, [isAbout, pathname]);

  const openDrawer = () => {
    selectHelp(null); // Die alte Karte hat nach dem Layoutwechsel keinen gueltigen Anker.
    if (isDesktop) {
      setDesktopExpanded(true);
    } else {
      setMobileOpen(true);
    }
  };

  const closeDrawer = () => {
    selectHelp(null);
    if (isDesktop) {
      setDesktopExpanded(false);
    } else {
      setMobileOpen(false);
    }
  };

  const navigateTo = (destination: "/" | "/settings" | TrainingRoute | "/about/method" | "/about/research" | "/about/project" | MajorDrawerRoute, beforeNavigate?: () => void) => {
    selectHelp(null);
    setMobileOpen(false);
    const navigate = () => {
      beforeNavigate?.();
      if (pathname === destination) return;
      // navigate() kehrt zu einer vorhandenen Stack-Seite zurück, wenn möglich.
      // So bleibt der Editor beim kurzen Öffnen der Einstellungen erhalten.
      router.navigate(destination);
    };
    if (pathname !== destination && trainingExitGuard.current) trainingExitGuard.current(navigate);
    else navigate();
  };

  const selectTraining = (route: TrainingRoute, mode?: RecallRouteMode) => {
    if (route !== listTrainerRoute || !mode) {
      navigateTo(route);
      return;
    }
    selectHelp(null);
    setMobileOpen(false);
    if (pathname === route && mode === recallDrawerMode(recallMode)) return;
    const navigate = () => router.navigate({ pathname: listTrainerRoute, params: { mode } });
    if (trainingExitGuard.current) trainingExitGuard.current(navigate);
    else navigate();
  };

  const selectDrawerLeaf = (node: Mode1DrawerNode) => {
    if (node.route) {
      if (settingsLoaded && settings.majorSystemEnabled) navigateTo(node.route);
      return;
    }
    const { subtype } = node;
    if (!subtype) return;
    navigateTo("/", () => requestList(node.listType, subtype));
  };

  const drawerContents = (
    <View style={[styles.drawerInner, compactPhone && { paddingLeft: insets.left + 12 }, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 14 }]}>
      <View style={styles.drawerTopRow}>
        <View style={styles.drawerHelpAnchor}>
          <Text style={styles.brand}>{t("navigation.menu")}</Text>
          <HelpSpot id="navigation.drawer" />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("navigation.closeDrawer")}
          onPress={closeDrawer}
          hitSlop={8}
          style={styles.iconButton}
        >
          <Text style={styles.iconButtonText}>‹</Text>
        </Pressable>
      </View>

      <View style={styles.menuSection}>
        <ScrollView
          style={styles.menuScroll}
          contentContainerStyle={styles.menuScrollContent}
          showsVerticalScrollIndicator
          nestedScrollEnabled
          scrollEventThrottle={32}
          onScroll={() => { if (selectedHelpId) selectHelp(null); }}
        >
          <Text style={styles.sectionTitle}>{t("navigation.modes")}</Text>
          <NavigationItem
            title={t("navigation.mode1")}
            symbol="▤"
            selected={isMode1}
            onPress={() => navigateTo("/")}
          />

          <View style={styles.treeRoot}>
            {MODE1_DRAWER_TREE.filter(node => !node.requiresMajorSystem || (settingsLoaded && settings.majorSystemEnabled)).map(node => (
              <DrawerTreeNode
                key={node.id}
                node={node}
                depth={0}
                expanded={expanded}
                activePath={activePath}
                selectedSubtype={pathname === "/" ? active.subtype : ""}
                selectedMajorRoute={selectedMajorRoute}
                majorSystemEnabled={settingsLoaded && settings.majorSystemEnabled}
                onToggle={toggleBranch}
                onSelect={selectDrawerLeaf}
                titleFor={titleFor}
              />
            ))}
          </View>

          <NavigationItem title={t("navigation.mode2")} symbol="◇" disabled />
          <TrainingDrawerNode node={trainingDrawerRoot} depth={-1} pathname={pathname} mode={recallMode}
            open={trainingOpen} onToggle={toggleTrainingBranch} onSelect={selectTraining} />

          {/* Informationsbereich ist kein vierter Lernmodus. */}
          <View style={[styles.separator, styles.aboutSeparator]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("navigation.about")}
            accessibilityState={{ expanded: aboutExpanded, selected: isAbout }}
            onPress={() => setAboutExpanded(value => !value)}
            style={({ pressed }) => [
              styles.treeItem,
              styles.aboutTreeItem,
              isAbout && styles.treeItemSelected,
              pressed && styles.navigationItemPressed,
            ]}
          >
            <View style={styles.treeChevron}>
              <View style={[styles.treeChevronMark, aboutExpanded && styles.treeChevronExpanded]} />
            </View>
            <Text style={[styles.treeText, styles.treeRootText, isAbout && styles.treeActiveText]}>
              {t("navigation.about")}
            </Text>
          </Pressable>
          {aboutExpanded && (
            <View style={styles.aboutChildren}>
              <NavigationItem
                title={t("navigation.aboutProject")}
                symbol="ⓘ"
                selected={pathname === "/about/project"}
                onPress={() => navigateTo("/about/project")}
              />
              <NavigationItem
                title={t("navigation.aboutMethod")}
                symbol="◈"
                selected={pathname === "/about/method"}
                onPress={() => navigateTo("/about/method")}
              />
              <NavigationItem
                title={t("navigation.aboutResearch")}
                symbol="⌕"
                selected={pathname === "/about/research"}
                onPress={() => navigateTo("/about/research")}
              />
            </View>
          )}
        </ScrollView>
      </View>

      <View style={styles.drawerBottom}>
        <View style={styles.separator} />
        <NavigationItem
          title={t("navigation.settings")}
          symbol="⚙"
          selected={isSettings}
          onPress={() => navigateTo("/settings")}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.shell}>
      {isDesktop && desktopExpanded && (
        <View style={[styles.desktopDrawer, { width: DRAWER_WIDTH }]}>
          {drawerContents}
        </View>
      )}

      <View style={styles.main}>
        <View style={[styles.header, { paddingTop: insets.top + 9 }, compactPhone && { paddingLeft: insets.left, paddingRight: insets.right }]}>
          <View style={[styles.headerLeft, !compactPhone && narrowHeader && { maxWidth: Math.max(160, mainWidth - 140) }, compactPhone && styles.nativeHeaderLeft]}>
            {(!isDesktop || !desktopExpanded) && (
              <View style={styles.drawerHelpAnchor}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("navigation.openDrawer")}
                onPress={openDrawer}
                hitSlop={8}
                style={styles.iconButton}
              >
                <Text style={styles.menuIconText}>☰</Text>
              </Pressable>
              <HelpSpot id="navigation.drawer" />
              </View>
            )}
            <Text numberOfLines={compactPhone ? undefined : 1} style={[styles.pageTitle, compactPhone && styles.phoneTitle]}>
              {pageTitle}
            </Text>
            {compactPhone && <Text style={[styles.headerBrand, styles.nativeBrand]}>Mnemo</Text>}
          </View>
          {/* Virtuelle Kopfzeile in VOLLER Fensterbreite, auch bei offenem Drawer.
              Sie wird um die Drawer-Breite zurueckversetzt, sodass "Mnemo"
              an derselben Bildschirm-X-Position wie bei geschlossenem Drawer steht. */}
          {!compactPhone && <View
            pointerEvents="none"
            style={[
              styles.headerBrandRail,
              { top: insets.top + 9, left: -drawerOffset, width },
            ]}
          >
            <View style={styles.headerBrandContent}>
              {brandOutside ? (
                <View style={styles.headerBrandOutside}>
                  <Text numberOfLines={1} style={styles.headerBrand}>Mnemo</Text>
                </View>
              ) : (
                <Text numberOfLines={1} style={styles.headerBrand}>Mnemo</Text>
              )}
            </View>
          </View>}
        </View>
        <TrainingExitGuardContext.Provider value={trainingExitGuard}>
          <View style={[styles.content, compactPhone && { paddingLeft: insets.left, paddingRight: insets.right }]}>{children}</View>
        </TrainingExitGuardContext.Provider>
      </View>

      {!isDesktop && mobileOpen && (
        <View style={styles.mobileOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("navigation.closeDrawer")}
            onPress={closeDrawer}
            style={styles.backdrop}
          />
          <View style={[styles.mobileDrawer, { width: Math.min(DRAWER_WIDTH, width * 0.88) }]}>
            {drawerContents}
          </View>
        </View>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  shell: {
    flex: 1, minHeight: 0,
    flexDirection: "row",
    backgroundColor: "#f4f4f4",
  },
  desktopDrawer: {
    backgroundColor: "#f9f9f9",
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: "#dddddd",
  },
  drawerInner: {
    flex: 1,
    paddingHorizontal: 12,
  },
  drawerHelpAnchor: {
    position: "relative",
  },
  drawerTopRow: {
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  brand: {
    ...typography.brand,
    color: "#171717",

  },
  iconButton: {
    height: 38,
    width: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  iconButtonText: {
    color: "#303030",
    fontSize: 33,
    lineHeight: 36,
  },
  menuSection: {
    flex: 1,
    minHeight: 0,
    marginTop: 20,
  },
  menuScroll: {
    flex: 1,
  },
  menuScrollContent: {
    paddingBottom: 14,
  },
  treeRoot: {
    marginTop: 5,
    marginBottom: 14,
    paddingLeft: 13,
    gap: 1,
  },
  treeItem: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 37,
    borderRadius: 10,
    paddingRight: 6,
    gap: 4,
  },
  treeItemSelected: {
    backgroundColor: "#e8e8e8",
  },
  treeChevron: {
    width: 16,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  treeChevronMark: {
    width: 8,
    height: 8,
    borderTopWidth: 1.6,
    borderRightWidth: 1.6,
    borderColor: "#747474",
    transform: [{ rotate: "45deg" }],
  },
  treeChevronExpanded: {
    transform: [{ rotate: "135deg" }],
  },
  treeChevronActive: {
    borderColor: "#222222",
  },
  treeText: {
    ...typography.caption,
    flex: 1,
    color: "#444444",

  },
  treeRootText: {
    ...typography.category,
  },
  treeBranchText: {
    ...typography.label,
  },
  treeSelectedText: {
    fontFamily: typography.labelStrong.fontFamily,
  },
  treeActiveText: {
    fontFamily: typography.labelStrong.fontFamily,
    color: "#222222",

  },
  sectionTitle: {
    ...typography.overline,
    color: "#808080",

    letterSpacing: 1,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  navigationItem: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 13,
    gap: 12,
  },
  navigationItemSelected: {
    backgroundColor: "#e8e8e8",
  },
  navigationItemPressed: {
    backgroundColor: "#ededed",
  },
  navigationItemDisabled: {
    opacity: 0.43,
  },
  dumbbell: { width: 19, height: 19, alignItems: "center", justifyContent: "center" },
  dumbbellShaft: { width: 3, height: 15, borderRadius: 1.5 },
  dumbbellPlate: { position: "absolute", left: 2, width: 15, height: 5, borderRadius: 2 },
  navigationIcon: { width: 19, alignItems: "center" },
  navigationFolderLabel: { flex: 1 },
  navigationSymbol: {
    width: 19,
    color: "#333333",
    fontSize: 19,
    textAlign: "center",
  },
  navigationText: {
    ...typography.label,
    flexShrink: 1,
    color: "#333333",

  },
  navigationTextSelected: {
    ...typography.labelStrong,
  },
  aboutSeparator: {
    marginTop: 14,
    marginBottom: 9,
  },
  aboutTreeItem: {
    paddingLeft: 13,
  },
  aboutChildren: {
    paddingLeft: 21,
    marginTop: 3,
    gap: 2,
  },
  drawerBottom: {
    marginTop: 8,
    gap: 10,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#dddddd",
    marginHorizontal: 6,
  },
  main: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#f4f4f4",
  },
  header: {
    minHeight: 61,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e3e3e3",
    backgroundColor: "#f4f4f4",
  },
  nativeHeaderLeft: { paddingLeft: 10, paddingRight: 14, minHeight: 44 },
  phoneTitle: { flex: 1, minWidth: 0 },
  nativeBrand: { fontSize: 23, lineHeight: 32, maxWidth: "48%", flexShrink: 1 },
  // Links wieder die alte, randnahe Navigation (wie vor der Zentrierung).
  headerLeft: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  // Ein rein visueller Layer. Seine Breite und sein X-Versatz kommen
  // aus dem Fenster, NICHT aus der aktuellen Groesse des Hauptbereichs.
  headerBrandRail: {
    position: "absolute",
    height: 38,
    justifyContent: "center",
  },
  // Exakt dieselbe Breite und horizontale Polsterung wie der Listen-Editor.
  headerBrandContent: {
    width: "100%",
    maxWidth: 900,
    height: 38,
    paddingHorizontal: 20,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "flex-end",
  },
  // Bei reichlich Platz: geschlossene Position an der Editor-Inhaltskante.
  // Diese bleibt auch beim Oeffnen des Drawers dieselbe Bildschirmposition.
  headerBrandOutside: {
    position: "absolute",
    left: "100%",
    marginLeft: -20,
    top: 0,
    height: 38,
    justifyContent: "center",
  },
  menuIconText: {
    color: "#303030",
    fontSize: 22,
    lineHeight: 27,
  },
  pageTitle: {
    ...typography.labelStrong,
    color: "#303030",

    flexShrink: 1,
  },
  // Identische Schrift wie im Drawer; natuerliche Textbreite ohne Clamping.
  headerBrand: {
    ...typography.brand,
    color: "#171717",
    flexShrink: 0,
  },
  content: {
    flex: 1, minHeight: 0,
  },
  mobileOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
    flexDirection: "row",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.32)",
  },
  mobileDrawer: {
    zIndex: 1,
    height: "100%",
    backgroundColor: "#f9f9f9",
    borderRightColor: "#dddddd",
    borderRightWidth: StyleSheet.hairlineWidth,
  },
});
