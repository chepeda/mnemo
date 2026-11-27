import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import { getMnemonicLanguageInstruction, normalizeMnemonicLanguage } from "./aiLanguage.js";
import { majorWordKey, parseMajorGenerationRequest, findMajorDictionaryCandidatePools } from "./majorGeneration.js";

dotenv.config();

if (!process.env.OPENAI_API_KEY) {
  throw new Error(
    "OPENAI_API_KEY fehlt in server/.env"
  );
}

const app = express();

app.use(cors());
app.use(
  express.json({
    limit: "1mb",
  })
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const PORT =
  process.env.PORT || 3001;


// ====================================================
// LISTEN-DEFINITIONEN
// ====================================================
//
// "value" ist jetzt immer ein String.
//
// Beispiele:
//
// "47"
// "10000"
// "A"
// "a"
//
// Später können hier auch:
//
// "α"
// "ך"
// "+"
// "Na"
//
// hinzukommen.
// ====================================================

const GIT_BASH_COMMANDS = [
  {
    value: "git --version",
    meaning: "Git-Version anzeigen",
  },
  {
    value: "git init",
    meaning: "Repository initialisieren",
  },
  {
    value: "git clone <repository>",
    meaning: "Repository klonen",
  },
  {
    value: "git status",
    meaning: "Arbeitsstatus anzeigen",
  },
  {
    value: "git add <file>",
    meaning: "Datei vormerken",
  },
  {
    value: "git add .",
    meaning: "Alle Änderungen vormerken",
  },
  {
    value: "git commit -m <message>",
    meaning: "Commit erstellen",
  },
  {
    value: "git log",
    meaning: "Commit-Verlauf anzeigen",
  },
  {
    value: "git log --oneline",
    meaning: "Kurzen Commit-Verlauf anzeigen",
  },
  {
    value: "git diff",
    meaning: "Änderungen anzeigen",
  },
  {
    value: "git branch",
    meaning: "Branches anzeigen",
  },
  {
    value: "git branch <name>",
    meaning: "Branch erstellen",
  },
  {
    value: "git switch <branch>",
    meaning: "Branch wechseln",
  },
  {
    value: "git switch -c <branch>",
    meaning: "Branch erstellen und wechseln",
  },
  {
    value: "git checkout <branch>",
    meaning: "Branch auschecken",
  },
  {
    value: "git merge <branch>",
    meaning: "Branch zusammenführen",
  },
  {
    value: "git rebase <branch>",
    meaning: "Commits neu aufbauen",
  },
  {
    value: "git remote -v",
    meaning: "Remote-Repositories anzeigen",
  },
  {
    value: "git remote add origin <url>",
    meaning: "Remote origin hinzufügen",
  },
  {
    value: "git fetch",
    meaning: "Remote-Daten abrufen",
  },
  {
    value: "git pull",
    meaning: "Remote-Änderungen holen",
  },
  {
    value: "git push",
    meaning: "Commits hochladen",
  },
  {
    value: "git push -u origin <branch>",
    meaning: "Branch hochladen und verknüpfen",
  },
  {
    value: "git stash",
    meaning: "Änderungen zwischenlagern",
  },
  {
    value: "git stash pop",
    meaning: "Zwischengelagerte Änderungen anwenden",
  },
  {
    value: "git tag",
    meaning: "Tags anzeigen",
  },
  {
    value: "git tag <name>",
    meaning: "Tag erstellen",
  },
  {
    value: "git restore <file>",
    meaning: "Dateiänderungen zurücksetzen",
  },
  {
    value: "git reset <file>",
    meaning: "Datei aus Staging entfernen",
  },
  {
    value: "git reset --hard",
    meaning: "Änderungen vollständig verwerfen",
  },
  {
    value: "git rm <file>",
    meaning: "Datei aus Git entfernen",
  },
  {
    value: "git mv <old> <new>",
    meaning: "Datei in Git verschieben",
  },
  {
    value: "git show",
    meaning: "Commit-Details anzeigen",
  },
  {
    value: "git reflog",
    meaning: "Referenzverlauf anzeigen",
  },
  {
    value: "git config --list",
    meaning: "Git-Konfiguration anzeigen",
  },
  {
    value: "git clean -fd",
    meaning: "Unversionierte Dateien entfernen",
  },
  {
    value: "git blame <file>",
    meaning: "Zeilenherkunft anzeigen",
  },
  {
    value: "git cherry-pick <commit>",
    meaning: "Einzelnen Commit übernehmen",
  },
];

const BASH_COMMANDS = [
  // ==================================================
  // GETTING INFO
  // ==================================================
  { value: "bash --version", meaning: "Bash-Version" },
  { value: "man", meaning: "Handbuch" },
  { value: "help", meaning: "Bash-Hilfe" },
  { value: "ls --help", meaning: "ls-Hilfe" },
  { value: "--help", meaning: "Befehlshilfe" },
  { value: "date", meaning: "Datum/Zeit" },
  { value: "cal", meaning: "Kalender" },
  { value: "whoami", meaning: "Aktueller Benutzer" },
  { value: "pwd", meaning: "Aktueller Pfad" },
  { value: "clear", meaning: "Terminal leeren" },
  { value: "echo", meaning: "Text ausgeben" },
  { value: "uname", meaning: "Systeminfo" },
  { value: "hostname", meaning: "Rechnername" },
  { value: "id", meaning: "Benutzer-ID" },

  // ==================================================
  // NAVIGATING YOUR OWN SYSTEM
  // ==================================================
  { value: "echo -n", meaning: "Ohne Zeilenumbruch" },
  { value: "cd", meaning: "Verzeichnis wechseln" },
  { value: "cd <directory>", meaning: "In Verzeichnis" },
  { value: "cd ..", meaning: "Eine Ebene hoch" },
  { value: "ls", meaning: "Dateien anzeigen" },
  { value: "ls -a", meaning: "Auch versteckte" },
  { value: "ls -l", meaning: "Lange Ansicht" },
  { value: "ls -al", meaning: "Versteckt + lang" },
  { value: "ls -als", meaning: "Lang + Größe" },
  { value: "tree", meaning: "Verzeichnisbaum" },
  { value: "realpath <path>", meaning: "Absoluter Pfad" },
  { value: "basename <path>", meaning: "Dateiname" },
  { value: "dirname <path>", meaning: "Verzeichnispfad" },

  // ==================================================
  // CREATE, EDIT, EXPLORE
  // ==================================================
  { value: "mkdir <directory>", meaning: "Ordner erstellen" },
  { value: "rmdir <directory>", meaning: "Leeren Ordner löschen" },
  { value: "touch <file>", meaning: "Datei erstellen" },
  {
    value: 'echo "something" >> <file>',
    meaning: "Text anhängen",
  },
  {
    value: 'echo "something" > <file>',
    meaning: "Datei überschreiben",
  },
  { value: "open .", meaning: "Finder öffnen" },
  { value: "start .", meaning: "Explorer öffnen" },
  { value: "ln <source> <link>", meaning: "Link erstellen" },
  { value: "file <file>", meaning: "Dateityp" },
  { value: "stat <file>", meaning: "Dateiinfos" },

  // ==================================================
  // PREVIEWING FILES
  // ==================================================
  { value: "cat <file>", meaning: "Datei anzeigen" },
  { value: "less <file>", meaning: "Datei blättern" },
  { value: "head <file>", meaning: "Anfang anzeigen" },
  { value: "tail <file>", meaning: "Ende anzeigen" },
  { value: "wc <file>", meaning: "Text zählen" },

  // ==================================================
  // EDITING FILES
  // ==================================================
  { value: "nano <file>", meaning: "Datei bearbeiten" },
  { value: "Ctrl+X", meaning: "Editor verlassen" },
  {
    value: "mv <source> <destination>",
    meaning: "Verschieben",
  },
  {
    value: "cp <source> <destination>",
    meaning: "Kopieren",
  },
  { value: "rm <file>", meaning: "Datei löschen" },
  {
    value: "rm -r <directory>",
    meaning: "Ordner rekursiv löschen",
  },
  { value: "find", meaning: "Dateien suchen" },
  {
    value: "find . -name <filename>",
    meaning: "Nach Name suchen",
  },
  { value: "grep", meaning: "Text suchen" },
  {
    value: 'grep "<text>" <file>',
    meaning: "In Datei suchen",
  },

  // ==================================================
  // PIPELINES / HISTORY
  // ==================================================
  { value: "|", meaning: "Pipeline" },
  { value: ">", meaning: "Umleiten/überschreiben" },
  { value: ">>", meaning: "Umleiten/anhängen" },
  { value: "<", meaning: "Eingabe umleiten" },
  { value: "ls | wc -l", meaning: "Einträge zählen" },
  {
    value: "cat <file> | grep <text>",
    meaning: "Text filtern",
  },
  { value: "history", meaning: "Verlauf anzeigen" },
  { value: "top", meaning: "Prozesse live" },
  { value: "htop", meaning: "Prozesse interaktiv" },
  { value: "tasklist", meaning: "Windows-Prozesse" },
  { value: "Ctrl+R", meaning: "Verlauf durchsuchen" },

  // ==================================================
  // ALIASES
  // ==================================================
  { value: "alias", meaning: "Aliase anzeigen" },
  {
    value: 'alias <name>="<command>"',
    meaning: "Alias erstellen",
  },
  { value: "unalias <name>", meaning: "Alias löschen" },
  {
    value: "touch ~/.bash_profile",
    meaning: "Profil erstellen",
  },
  {
    value: "source ~/.bash_profile",
    meaning: "Profil laden",
  },
  {
    value: "source ~/.bashrc",
    meaning: "Bashrc laden",
  },

  // ==================================================
  // SCRIPTING – VARIABLES
  // ==================================================
  { value: "<name>=<value>", meaning: "Variable setzen" },
  { value: "$<variable>", meaning: "Variable lesen" },
  { value: "$age", meaning: "Variable age" },
  { value: "echo $age", meaning: "Variable ausgeben" },
  { value: "printf", meaning: "Formatiert ausgeben" },
  { value: "read", meaning: "Eingabe lesen" },

  // ==================================================
  // ENVIRONMENT / SHELL STATE
  // ==================================================
  { value: "export", meaning: "Variable exportieren" },
  { value: "unset", meaning: "Variable löschen" },
  { value: "env", meaning: "Umgebung anzeigen" },
  { value: "source", meaning: "Datei einlesen" },
  { value: "exec", meaning: "Prozess ersetzen" },
  { value: "command", meaning: "Befehl ausführen" },

  // ==================================================
  // LOGIC
  // ==================================================
  { value: "test", meaning: "Bedingung prüfen" },
  { value: "true", meaning: "Erfolg" },
  { value: "false", meaning: "Fehlschlag" },
  { value: "[ condition ]", meaning: "Bedingung testen" },

  // ==================================================
  // LOOPS, CONDITIONALS, FUNCTIONS
  // ==================================================
  { value: "for ... in ...", meaning: "For-Schleife" },
  { value: "do", meaning: "Block starten" },
  { value: "done", meaning: "Schleife beenden" },

  {
    value: `for i in 1 2 3
do
  echo $i
done`,
    meaning: "For-Liste",
  },

  {
    value: `for i in {0..10..2}
do
  echo $i
done`,
    meaning: "For-Schritte",
  },

  {
    value: `for (( ; ; ))
do
  echo 1
done`,
    meaning: "Endlosschleife",
  },

  { value: "Ctrl+C", meaning: "Prozess stoppen" },
  { value: "while", meaning: "While-Schleife" },

  {
    value: `while [ $age -le 10 ]
do
  age=$((age + 1))
  echo $age
done`,
    meaning: "While-Muster",
  },

  { value: "if", meaning: "Bedingung" },
  { value: "then", meaning: "Dann" },
  { value: "else", meaning: "Sonst" },
  { value: "fi", meaning: "If beenden" },

  {
    value: `if [ $number -le 13 ]
then
  echo "hello"
else
  echo "something else"
fi`,
    meaning: "If-Muster",
  },

  { value: "function", meaning: "Funktion definieren" },

  {
    value: `function hey () {
  echo "Hey"
}`,
    meaning: "Funktions-Muster",
  },

  // ==================================================
  // TEXT PROCESSING
  // ==================================================
  { value: "sort", meaning: "Sortieren" },
  { value: "uniq", meaning: "Duplikate filtern" },
  { value: "cut", meaning: "Spalten schneiden" },
  { value: "paste", meaning: "Zeilen verbinden" },
  { value: "tr", meaning: "Zeichen ersetzen" },
  { value: "sed", meaning: "Text bearbeiten" },
  { value: "awk", meaning: "Text auswerten" },
  { value: "diff", meaning: "Unterschiede zeigen" },
  { value: "cmp", meaning: "Dateien vergleichen" },
  { value: "tee", meaning: "Ausgabe verzweigen" },

  // ==================================================
  // SEARCHING / COMMAND LOOKUP
  // ==================================================
  { value: "locate", meaning: "Dateien finden" },
  { value: "which", meaning: "Befehlspfad" },
  { value: "whereis", meaning: "Programm finden" },
  { value: "type", meaning: "Befehlstyp" },

  // ==================================================
  // GIT
  // ==================================================
  { value: "git init", meaning: "Repo erstellen" },
  { value: "git add <file>", meaning: "Datei stagen" },
  {
    value: "git restore --staged <file>",
    meaning: "Unstagen",
  },
  {
    value: 'git commit -m "<message>"',
    meaning: "Commit + Nachricht",
  },
  {
    value: "git commit -a",
    meaning: "Änderungen auto-stagen",
  },
  {
    value: "git commit -m",
    meaning: "Nachricht angeben",
  },
  {
    value: "git commit -am",
    meaning: "Stagen + Nachricht",
  },
  { value: "git log", meaning: "Commit-Verlauf" },
  {
    value: "git reset --hard <commit_id>",
    meaning: "Hart zurücksetzen",
  },
  {
    value: "git remote add <name> <url>",
    meaning: "Remote hinzufügen",
  },
  {
    value: "git clone <url>",
    meaning: "Repo klonen",
  },
  {
    value: "git pull <remote> <branch>",
    meaning: "Änderungen holen",
  },
  {
    value: "git push <remote> <branch>",
    meaning: "Änderungen senden",
  },
  { value: "git branch", meaning: "Branches anzeigen" },
  {
    value: "git branch <name>",
    meaning: "Branch erstellen",
  },
  {
    value: "git checkout <branch>",
    meaning: "Branch wechseln",
  },
  {
    value: "git checkout -b <branch>",
    meaning: "Erstellen + wechseln",
  },
  {
    value: "git merge <branch>",
    meaning: "Branch mergen",
  },

  // ==================================================
  // USERS AND PERMISSIONS
  // ==================================================
  { value: "chmod", meaning: "Rechte ändern" },
  { value: "chown", meaning: "Besitzer ändern" },
  { value: "chgrp", meaning: "Gruppe ändern" },
  { value: "umask", meaning: "Standardrechte" },
  { value: "sudo", meaning: "Als Admin" },
  { value: "su", meaning: "Benutzer wechseln" },
  { value: "groups", meaning: "Gruppen anzeigen" },
  { value: "who", meaning: "Benutzer anzeigen" },
  { value: "w", meaning: "Benutzeraktivität" },

  // ==================================================
  // PROCESSES / JOB CONTROL
  // ==================================================
  { value: "ps", meaning: "Prozesse anzeigen" },
  { value: "pgrep", meaning: "Prozess suchen" },
  {
    value: "pkill",
    meaning: "Prozess per Name stoppen",
  },
  { value: "kill", meaning: "Prozess stoppen" },
  { value: "jobs", meaning: "Jobs anzeigen" },
  { value: "bg", meaning: "Job Hintergrund" },
  { value: "fg", meaning: "Job Vordergrund" },
  { value: "nohup", meaning: "Weiterlaufen lassen" },
  { value: "nice", meaning: "Priorität setzen" },
  { value: "renice", meaning: "Priorität ändern" },
  { value: "time", meaning: "Laufzeit messen" },
  { value: "sleep", meaning: "Warten" },

  // ==================================================
  // SYSTEM / STORAGE
  // ==================================================
  { value: "df", meaning: "Speicherplatz" },
  { value: "du", meaning: "Ordnergröße" },
  { value: "free", meaning: "Arbeitsspeicher" },
  { value: "reset", meaning: "Terminal zurücksetzen" },

  // ==================================================
  // ARCHIVES / COMPRESSION
  // ==================================================
  { value: "tar", meaning: "Archiv erstellen" },
  { value: "gzip", meaning: "Gzip komprimieren" },
  { value: "gunzip", meaning: "Gzip entpacken" },
  { value: "zip", meaning: "ZIP erstellen" },
  { value: "unzip", meaning: "ZIP entpacken" },

  // ==================================================
  // NETWORKING / REMOTE ACCESS
  // ==================================================
  { value: "ssh", meaning: "Remote anmelden" },
  { value: "scp", meaning: "Remote kopieren" },
  { value: "rsync", meaning: "Dateien synchronisieren" },
  { value: "curl", meaning: "URL abrufen" },
  { value: "wget", meaning: "Datei herunterladen" },
];

const PYTHON_FUNCTIONS = [
  {
    value: "abs(number)",
    meaning: "Absolutwert",
  },
  {
    value: "all(iterable)",
    meaning: "Alle wahr?",
  },
  {
    value: "any(iterable)",
    meaning: "Eines wahr?",
  },
  {
    value: "ascii(object)",
    meaning: "ASCII-Darstellung",
  },
  {
    value: "bin(integer)",
    meaning: "Binärdarstellung",
  },

  {
    value: "callable(object)",
    meaning: "Aufrufbar?",
  },
  {
    value: "chr(integer)",
    meaning: "Zeichen aus Code",
  },
  {
    value: "compile(source, filename, mode)",
    meaning: "Code kompilieren",
  },

  {
    value: "delattr(object, name)",
    meaning: "Attribut löschen",
  },
  {
    value: "dir([object])",
    meaning: "Attribute anzeigen",
  },
  {
    value: "divmod(a, b)",
    meaning: "Division + Rest",
  },

  {
    value: "enumerate(iterable, start=0)",
    meaning: "Index + Wert",
  },
  {
    value: "eval(expression)",
    meaning: "Ausdruck ausführen",
  },
  {
    value: "exec(code)",
    meaning: "Code ausführen",
  },

  {
    value: "filter(function, iterable)",
    meaning: "Werte filtern",
  },
  {
    value: "format(value, format_spec)",
    meaning: "Wert formatieren",
  },

  {
    value: "getattr(object, name)",
    meaning: "Attribut holen",
  },
  {
    value: "globals()",
    meaning: "Globale Variablen",
  },

  {
    value: "hasattr(object, name)",
    meaning: "Attribut vorhanden?",
  },
  {
    value: "hash(object)",
    meaning: "Hashwert",
  },
  {
    value: "help([object])",
    meaning: "Hilfe anzeigen",
  },
  {
    value: "hex(integer)",
    meaning: "Hexdarstellung",
  },

  {
    value: "id(object)",
    meaning: "Objekt-ID",
  },
  {
    value: "input([prompt])",
    meaning: "Eingabe lesen",
  },
  {
    value: "isinstance(object, classinfo)",
    meaning: "Typ prüfen",
  },
  {
    value: "issubclass(class, classinfo)",
    meaning: "Unterklasse prüfen",
  },
  {
    value: "iter(object[, sentinel])",
    meaning: "Iterator erstellen",
  },

  {
    value: "len(object)",
    meaning: "Länge",
  },
  {
    value: "locals()",
    meaning: "Lokale Variablen",
  },

  {
    value: "map(function, iterable, ...)",
    meaning: "Funktion anwenden",
  },
  {
    value: "max(iterable)",
    meaning: "Maximum",
  },
  {
    value: "min(iterable)",
    meaning: "Minimum",
  },

  {
    value: "next(iterator[, default])",
    meaning: "Nächstes Element",
  },

  {
    value: "oct(integer)",
    meaning: "Oktaldarstellung",
  },
  {
    value: 'open(file, mode="r")',
    meaning: "Datei öffnen",
  },
  {
    value: "ord(character)",
    meaning: "Zeichencode",
  },

  {
    value: "pow(base, exponent[, mod])",
    meaning: "Potenz",
  },
  {
    value: "print(value, ...)",
    meaning: "Wert(e) ausgeben",
  },

  {
    value: "range(start, stop[, step])",
    meaning: "Zahlenfolge",
  },
  {
    value: "repr(object)",
    meaning: "Objektdarstellung",
  },
  {
    value: "reversed(sequence)",
    meaning: "Reihenfolge umkehren",
  },
  {
    value: "round(number[, ndigits])",
    meaning: "Runden",
  },

  {
    value: "setattr(object, name, value)",
    meaning: "Attribut setzen",
  },
  {
    value: "sorted(iterable)",
    meaning: "Sortieren",
  },
  {
    value: "sum(iterable, start=0)",
    meaning: "Summe",
  },

  {
    value: "vars([object])",
    meaning: "Attribute anzeigen",
  },

  {
    value: "zip(iterable1, iterable2, ...)",
    meaning: "Iterables verbinden",
  },
];

const CODING_SYNTAX = [
  // Grundbegriffe
  { value: "syntax", meaning: "Schreibregeln" },
  { value: "statement", meaning: "Anweisung" },
  { value: "expression", meaning: "Ausdruck" },
  { value: "literal", meaning: "Direkter Wert" },
  { value: "identifier", meaning: "Bezeichner" },

  { value: "variable", meaning: "Veränderlicher Wert" },
  { value: "constant", meaning: "Fester Wert" },
  { value: "assignment", meaning: "Zuweisung" },

  { value: "operator", meaning: "Rechen- oder Logikzeichen" },
  { value: "operand", meaning: "Eingabe eines Operators" },

  { value: "type", meaning: "Datentyp" },
  { value: "type conversion", meaning: "Typumwandlung" },

  // Funktionen
  { value: "argument", meaning: "Übergebener Wert" },
  { value: "parameter", meaning: "Funktionsplatzhalter" },

  {
    value: "positional argument",
    meaning: "Argument nach Position",
  },
  {
    value: "named argument",
    meaning: "Benanntes Argument",
  },
  {
    value: "optional argument",
    meaning: "Optionales Argument",
  },
  {
    value: "return value",
    meaning: "Rückgabewert",
  },

  { value: "function", meaning: "Funktion" },
  { value: "method", meaning: "Objektfunktion" },

  {
    value: "function call",
    meaning: "Funktionsaufruf",
  },
  {
    value: "callback",
    meaning: "Später aufgerufene Funktion",
  },
  {
    value: "anonymous function",
    meaning: "Funktion ohne Namen",
  },
  {
    value: "recursion",
    meaning: "Selbstaufruf einer Funktion",
  },

  // Iteration und Datenstrukturen
  {
    value: "iterable",
    meaning: "Durchlaufbares Objekt",
  },
  {
    value: "iterator",
    meaning: "Liefert nacheinander Werte",
  },
  {
    value: "sequence",
    meaning: "Geordnete Folge",
  },
  {
    value: "collection",
    meaning: "Wertesammlung",
  },
  {
    value: "array",
    meaning: "Indexierte Datenreihe",
  },
  {
    value: "list",
    meaning: "Geordnete Sammlung",
  },
  {
    value: "tuple",
    meaning: "Feste Folge",
  },
  {
    value: "set",
    meaning: "Sammlung eindeutiger Werte",
  },
  {
    value: "map",
    meaning: "Schlüssel-Wert-Struktur",
  },
  {
    value: "dictionary",
    meaning: "Schlüssel-Wert-Struktur",
  },

  { value: "key", meaning: "Schlüssel" },
  { value: "value", meaning: "Wert" },
  { value: "index", meaning: "Position" },
  { value: "slice", meaning: "Teilbereich" },

  // Datentypen
  { value: "string", meaning: "Zeichenkette" },
  { value: "integer", meaning: "Ganzzahl" },
  { value: "float", meaning: "Gleitkommazahl" },
  { value: "boolean", meaning: "Wahrheitswert" },
  { value: "null value", meaning: "Kein Wert" },

  // Programmfluss
  { value: "condition", meaning: "Bedingung" },
  { value: "branch", meaning: "Programmzweig" },
  { value: "loop", meaning: "Wiederholung" },
  { value: "code block", meaning: "Zusammengehöriger Codeblock" },

  // Gültigkeitsbereiche
  { value: "scope", meaning: "Gültigkeitsbereich" },

  {
    value: "local variable",
    meaning: "Lokale Variable",
  },
  {
    value: "global variable",
    meaning: "Globale Variable",
  },

  // Objektorientierung
  { value: "class", meaning: "Objektvorlage" },
  { value: "object", meaning: "Objekt" },
  { value: "instance", meaning: "Instanz einer Klasse" },
  { value: "attribute", meaning: "Objekteigenschaft" },
  { value: "property", meaning: "Gekapselte Eigenschaft" },

  // Organisation
  { value: "module", meaning: "Code-Modul" },
  { value: "package", meaning: "Modulsammlung" },
  { value: "import", meaning: "Code einbinden" },

  // Fehler und Ausführung
  { value: "exception", meaning: "Ausnahmefehler" },
  { value: "runtime", meaning: "Laufzeit" },
  { value: "compile time", meaning: "Kompilierzeit" },
];

const LIST_DEFINITIONS = {
  zeroToHundred: {
    listType: "numbers",

    values: Array.from(
      { length: 101 },
      (_, index) =>
        String(index)
    ),
  },

  thousands: {
    listType: "numbers",

    values: Array.from(
      { length: 20 },
      (_, index) =>
        String(
          (index + 1) * 1000
        )
    ),
  },

  latinUppercase: {
    listType: "letters",

    values:
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        .split(""),
  },

  latinLowercase: {
    listType: "letters",

    values:
      "abcdefghijklmnopqrstuvwxyz"
        .split(""),
  },

  greekUppercase: {
    listType: "letters",

    values: [
      "Α", "Β", "Γ", "Δ", "Ε", "Ζ",
      "Η", "Θ", "Ι", "Κ", "Λ", "Μ",
      "Ν", "Ξ", "Ο", "Π", "Ρ", "Σ",
      "Τ", "Υ", "Φ", "Χ", "Ψ", "Ω",
    ],

    metadataByValue: {
      "Α": { transcription: "Alpha" },
      "Β": { transcription: "Beta" },
      "Γ": { transcription: "Gamma" },
      "Δ": { transcription: "Delta" },
      "Ε": { transcription: "Epsilon" },
      "Ζ": { transcription: "Zeta" },
      "Η": { transcription: "Eta" },
      "Θ": { transcription: "Theta" },
      "Ι": { transcription: "Iota" },
      "Κ": { transcription: "Kappa" },
      "Λ": { transcription: "Lambda" },
      "Μ": { transcription: "My" },
      "Ν": { transcription: "Ny" },
      "Ξ": { transcription: "Xi" },
      "Ο": { transcription: "Omikron" },
      "Π": { transcription: "Pi" },
      "Ρ": { transcription: "Rho" },
      "Σ": { transcription: "Sigma" },
      "Τ": { transcription: "Tau" },
      "Υ": { transcription: "Ypsilon" },
      "Φ": { transcription: "Phi" },
      "Χ": { transcription: "Chi" },
      "Ψ": { transcription: "Psi" },
      "Ω": { transcription: "Omega" },
    },
  },

  greekLowercase: {
    listType: "letters",

    values: [
      "α", "β", "γ", "δ", "ε", "ζ",
      "η", "θ", "ι", "κ", "λ", "μ",
      "ν", "ξ", "ο", "π", "ρ", "σ",
      "τ", "υ", "φ", "χ", "ψ", "ω",
    ],

    metadataByValue: {
      "α": { transcription: "Alpha" },
      "β": { transcription: "Beta" },
      "γ": { transcription: "Gamma" },
      "δ": { transcription: "Delta" },
      "ε": { transcription: "Epsilon" },
      "ζ": { transcription: "Zeta" },
      "η": { transcription: "Eta" },
      "θ": { transcription: "Theta" },
      "ι": { transcription: "Iota" },
      "κ": { transcription: "Kappa" },
      "λ": { transcription: "Lambda" },
      "μ": { transcription: "My" },
      "ν": { transcription: "Ny" },
      "ξ": { transcription: "Xi" },
      "ο": { transcription: "Omikron" },
      "π": { transcription: "Pi" },
      "ρ": { transcription: "Rho" },
      "σ": { transcription: "Sigma" },
      "τ": { transcription: "Tau" },
      "υ": { transcription: "Ypsilon" },
      "φ": { transcription: "Phi" },
      "χ": { transcription: "Chi" },
      "ψ": { transcription: "Psi" },
      "ω": { transcription: "Omega" },
    },
  },

  hebrew: {
    listType: "letters",

    values: [
      "א",
      "ב",
      "ג",
      "ד",
      "ה",
      "ו",
      "ז",
      "ח",
      "ט",
      "י",

      "כ",
      "ך",

      "ל",

      "מ",
      "ם",

      "נ",
      "ן",

      "ס",
      "ע",

      "פ",
      "ף",

      "צ",
      "ץ",

      "ק",
      "ר",
      "ש",
      "ת",
    ],

    metadataByValue: {
      "א": {
        transcription: "Alef",
      },

      "ב": {
        transcription: "Bet",
      },

      "ג": {
        transcription: "Gimel",
      },

      "ד": {
        transcription: "Dalet",
      },

      "ה": {
        transcription: "He",
      },

      "ו": {
        transcription: "Waw",
      },

      "ז": {
        transcription: "Zajin",
      },

      "ח": {
        transcription: "Chet",
      },

      "ט": {
        transcription: "Tet",
      },

      "י": {
        transcription: "Jod",
      },

      "כ": {
        transcription: "Kaf",
        groupId: "hebrew-kaf",
        groupRole: "primary",
      },

      "ך": {
        transcription: "Kaf final",
        groupId: "hebrew-kaf",
        groupRole: "related",
      },

      "ל": {
        transcription: "Lamed",
      },

      "מ": {
        transcription: "Mem",
        groupId: "hebrew-mem",
        groupRole: "primary",
      },

      "ם": {
        transcription: "Mem final",
        groupId: "hebrew-mem",
        groupRole: "related",
      },

      "נ": {
        transcription: "Nun",
        groupId: "hebrew-nun",
        groupRole: "primary",
      },

      "ן": {
        transcription: "Nun final",
        groupId: "hebrew-nun",
        groupRole: "related",
      },

      "ס": {
        transcription: "Samech",
      },

      "ע": {
        transcription: "Ajin",
      },

      "פ": {
        transcription: "Pe",
        groupId: "hebrew-pe",
        groupRole: "primary",
      },

      "ף": {
        transcription: "Pe final",
        groupId: "hebrew-pe",
        groupRole: "related",
      },

      "צ": {
        transcription: "Zadi",
        groupId: "hebrew-zadi",
        groupRole: "primary",
      },

      "ץ": {
        transcription: "Zadi final",
        groupId: "hebrew-zadi",
        groupRole: "related",
      },

      "ק": {
        transcription: "Qof",
      },

      "ר": {
        transcription: "Resch",
      },

      "ש": {
        transcription: "Schin",
      },

      "ת": {
        transcription: "Taw",
      },
    },
  },

  mathematicalSymbols: {
    listType: "science",

    values: [
      "+",
      "−",
      "×",
      "÷",
      "=",
      "≠",
      "<",
      ">",
      "≤",
      "≥",
      "±",
      "%",
      "√",
      "∞",
      "∑",
      "∫",
      "∧",
      "∨",
      "¬",
      "(",
      ")",
      "[",
      "]",
      "{",
      "}",
    ],

    metadataByValue: {
      "+": {
        meaning: "Addition",
        sharedOperatorKey: "addition",
      },

      "−": {
        meaning: "Subtraktion",
        sharedOperatorKey: "subtraction",
      },

      "×": {
        meaning: "Multiplikation",
        sharedOperatorKey: "multiplication",
      },

      "÷": {
        meaning: "Division",
        sharedOperatorKey: "division",
      },

      "=": {
        meaning: "Gleich",
        sharedOperatorKey: "equals",
      },

      "≠": {
        meaning: "Ungleich",
        sharedOperatorKey: "not-equal",
      },

      "<": {
        meaning: "Kleiner als",
        sharedOperatorKey: "less-than",
      },

      ">": {
        meaning: "Größer als",
        sharedOperatorKey: "greater-than",
      },

      "≤": {
        meaning: "Kleiner oder gleich",
        sharedOperatorKey: "less-or-equal",
      },

      "≥": {
        meaning: "Größer oder gleich",
        sharedOperatorKey: "greater-or-equal",
      },

      "±": {
        meaning: "Plusminus",
      },

      "%": {
        meaning: "Prozent",
      },

      "√": {
        meaning: "Wurzel",
      },

      "∞": {
        meaning: "Unendlich",
      },

      "∑": {
        meaning: "Summe",
      },

      "∫": {
        meaning: "Integral",
      },

      "∧": {
        meaning: "Logisches UND",
        sharedOperatorKey: "logical-and",
      },

      "∨": {
        meaning: "Logisches ODER",
        sharedOperatorKey: "logical-or",
      },

      "¬": {
        meaning: "Logisches NICHT",
        sharedOperatorKey: "logical-not",
      },

      "(": {
        meaning: "Runde Klammer auf",
        sharedOperatorKey: "round-bracket-open",
        pairId: "round-brackets",
        pairRole: "opening",
      },

      ")": {
        meaning: "Runde Klammer zu",
        sharedOperatorKey: "round-bracket-close",
        pairId: "round-brackets",
        pairRole: "closing",
      },

      "[": {
        meaning: "Eckige Klammer auf",
        sharedOperatorKey: "square-bracket-open",
        pairId: "square-brackets",
        pairRole: "opening",
      },

      "]": {
        meaning: "Eckige Klammer zu",
        sharedOperatorKey: "square-bracket-close",
        pairId: "square-brackets",
        pairRole: "closing",
      },

      "{": {
        meaning: "Geschweifte Klammer auf",
        sharedOperatorKey: "curly-bracket-open",
        pairId: "curly-brackets",
        pairRole: "opening",
      },

      "}": {
        meaning: "Geschweifte Klammer zu",
        sharedOperatorKey: "curly-bracket-close",
        pairId: "curly-brackets",
        pairRole: "closing",
      },
    },
  },

  physicalSymbols: {
    listType: "science",

    values: [
      "F",
      "m",
      "a",
      "v",
      "s",
      "t",
      "E",
      "P",
      "p",
      "I",
      "U",
      "R",
      "f",
      "λ",
      "ρ",
    ],

    metadataByValue: {
      "F": { meaning: "Kraft" },
      "m": { meaning: "Masse" },
      "a": { meaning: "Beschleunigung" },
      "v": { meaning: "Geschwindigkeit" },
      "s": { meaning: "Weg" },
      "t": { meaning: "Zeit" },
      "E": { meaning: "Energie" },
      "P": { meaning: "Leistung" },
      "p": { meaning: "Impuls / Druck" },
      "I": { meaning: "Stromstärke" },
      "U": { meaning: "Spannung" },
      "R": { meaning: "Widerstand" },
      "f": { meaning: "Frequenz" },
      "λ": { meaning: "Wellenlänge" },
      "ρ": { meaning: "Dichte" },
    },
  },

  chemicalSymbols: {
    listType: "science",

    values: [
      "H",
      "He",
      "C",
      "N",
      "O",
      "F",
      "Na",
      "Mg",
      "Al",
      "Si",
      "P",
      "S",
      "Cl",
      "K",
      "Ca",
      "Fe",
      "Cu",
      "Zn",
      "Ag",
      "I",
      "Au",
      "Hg",
      "Pb",
      "U",
    ],

    metadataByValue: {
      "H": { meaning: "Wasserstoff" },
      "He": { meaning: "Helium" },
      "C": { meaning: "Kohlenstoff" },
      "N": { meaning: "Stickstoff" },
      "O": { meaning: "Sauerstoff" },
      "F": { meaning: "Fluor" },
      "Na": { meaning: "Natrium" },
      "Mg": { meaning: "Magnesium" },
      "Al": { meaning: "Aluminium" },
      "Si": { meaning: "Silicium" },
      "P": { meaning: "Phosphor" },
      "S": { meaning: "Schwefel" },
      "Cl": { meaning: "Chlor" },
      "K": { meaning: "Kalium" },
      "Ca": { meaning: "Calcium" },
      "Fe": { meaning: "Eisen" },
      "Cu": { meaning: "Kupfer" },
      "Zn": { meaning: "Zink" },
      "Ag": { meaning: "Silber" },
      "I": { meaning: "Iod" },
      "Au": { meaning: "Gold" },
      "Hg": { meaning: "Quecksilber" },
      "Pb": { meaning: "Blei" },
      "U": { meaning: "Uran" },
    },
  },  

  itSymbols: {
    listType: "science",

    values: [
      "+",
      "-",
      "*",
      "/",
      "=",
      "==",
      "!=",
      "<",
      ">",
      "<=",
      ">=",
      "&&",
      "||",
      "!",
      "%",
      "(",
      ")",
      "[",
      "]",
      "{",
      "}",
    ],

    metadataByValue: {
      "+": {
        meaning: "Addition",
        sharedOperatorKey: "addition",
      },

      "-": {
        meaning: "Subtraktion",
        sharedOperatorKey: "subtraction",
      },

      "*": {
        meaning: "Multiplikation",
        sharedOperatorKey: "multiplication",
      },

      "/": {
        meaning: "Division",
        sharedOperatorKey: "division",
      },

      "=": {
        meaning: "Zuweisung",
      },

      "==": {
        meaning: "Gleichheitsvergleich",
      },

      "!=": {
        meaning: "Ungleich",
        sharedOperatorKey: "not-equal",
      },

      "<": {
        meaning: "Kleiner als",
        sharedOperatorKey: "less-than",
      },

      ">": {
        meaning: "Größer als",
        sharedOperatorKey: "greater-than",
      },

      "<=": {
        meaning: "Kleiner oder gleich",
        sharedOperatorKey: "less-or-equal",
      },

      ">=": {
        meaning: "Größer oder gleich",
        sharedOperatorKey: "greater-or-equal",
      },

      "&&": {
        meaning: "Logisches UND",
        sharedOperatorKey: "logical-and",
      },

      "||": {
        meaning: "Logisches ODER",
        sharedOperatorKey: "logical-or",
      },

      "!": {
        meaning: "Logisches NICHT",
        sharedOperatorKey: "logical-not",
      },

      "%": {
        meaning: "Modulo",
      },

      "(": {
        meaning: "Runde Klammer auf",
        sharedOperatorKey: "round-bracket-open",
        pairId: "round-brackets",
        pairRole: "opening",
      },

      ")": {
        meaning: "Runde Klammer zu",
        sharedOperatorKey: "round-bracket-close",
        pairId: "round-brackets",
        pairRole: "closing",
      },

      "[": {
        meaning: "Eckige Klammer auf",
        sharedOperatorKey: "square-bracket-open",
        pairId: "square-brackets",
        pairRole: "opening",
      },

      "]": {
        meaning: "Eckige Klammer zu",
        sharedOperatorKey: "square-bracket-close",
        pairId: "square-brackets",
        pairRole: "closing",
      },

      "{": {
        meaning: "Geschweifte Klammer auf",
        sharedOperatorKey: "curly-bracket-open",
        pairId: "curly-brackets",
        pairRole: "opening",
      },

      "}": {
        meaning: "Geschweifte Klammer zu",
        sharedOperatorKey: "curly-bracket-close",
        pairId: "curly-brackets",
        pairRole: "closing",
      },
    },
  },

  bashCommands: {
    listType: "science",

    values: BASH_COMMANDS.map(
      (item) => item.value
    ),

    metadataByValue:
      Object.fromEntries(
        BASH_COMMANDS.map(
          (item) => [
            item.value,
            {
              meaning:
                item.meaning,
            },
          ]
        )
      ),
  },

  gitBashCommands: {
    listType: "science",

    values:
      GIT_BASH_COMMANDS.map(
        (item) => item.value
      ),

    metadataByValue:
      Object.fromEntries(
        GIT_BASH_COMMANDS.map(
          (item) => [
            item.value,
            {
              meaning:
                item.meaning,
            },
          ]
        )
      ),
  },

  pythonFunctions: {
    listType: "science",

    values: PYTHON_FUNCTIONS.map(
      (item) => item.value
    ),

    metadataByValue:
      Object.fromEntries(
        PYTHON_FUNCTIONS.map(
          (item) => [
            item.value,
            {
              meaning:
                item.meaning,
            },
          ]
        )
      ),
  },

  codingSyntax: {
    listType: "science",

    values: CODING_SYNTAX.map(
      (item) => item.value
    ),

    metadataByValue:
      Object.fromEntries(
        CODING_SYNTAX.map(
          (item) => [
            item.value,
            {
              meaning:
                item.meaning,
            },
          ]
        )
      ),
  },

};


// ====================================================
// BATCH-GRÖSSEN
// ====================================================

const BATCH_SIZES = {
  zeroToHundred: 20,
  thousands: 20,

  latinUppercase: 13,
  latinLowercase: 13,
  greekUppercase: 12,
  greekLowercase: 12,
  hebrew: 14,

  mathematicalSymbols: 13,
  physicalSymbols: 15,
  chemicalSymbols: 12,
  itSymbols: 11,

  bashCommands: 20,
  gitBashCommands: 20,
  pythonFunctions: 20,
  codingSyntax: 20,
};


// ====================================================
// SYMBOL-KATEGORIEN
// ====================================================
//
// famousPeople, fictionalCharacters und superheroes
// sind bereits vorbereitet, aber standardmäßig
// deaktiviert.
//
// Später kann das Frontend einzelne Kategorien
// aktivieren/deaktivieren.
// ====================================================

const SYMBOL_CATEGORIES = {
  general: {
    label: "Allgemein",

    instruction:
      "Konkrete, eindeutig bildlich vorstellbare Begriffe aus abwechslungsreichen Alltagsbereichen. " +
      "Variiere stark zwischen Gegenständen, Tieren, Pflanzen, Fahrzeugen, Gebäuden, Werkzeugen, " +
      "Lebensmitteln, Musikinstrumenten, Kleidung, Haushaltsgegenständen, Berufen und anderen " +
      "klar visualisierbaren Dingen. Vermeide es, viele Begriffe aus demselben Bereich zu wählen.",
  },

  famousPeople: {
    label: "Bekannte Personen",

    instruction:
      "Sehr bekannte reale Persönlichkeiten mit starkem visuellen Wiedererkennungswert. " +
      "Verwende nur Personen, die sehr wahrscheinlich allgemein bekannt sind.",
  },

  fictionalCharacters: {
    label: "Fiktive Figuren",

    instruction:
      "Sehr bekannte und visuell eindeutig erkennbare fiktive Figuren aus Film, Literatur, " +
      "Märchen, Fernsehen, Spielen oder Comics.",
  },

  superheroes: {
    label: "Superhelden",

    instruction:
      "Sehr bekannte und visuell eindeutig erkennbare Superhelden.",
  },
};


// ====================================================
// STANDARDMÄSSIG AKTIVE KATEGORIEN
// ====================================================

const DEFAULT_ENABLED_CATEGORIES = [
  "general",
];


// ====================================================
// HILFSFUNKTIONEN
// ====================================================

function normalizeSymbol(
  symbol
) {
  return String(symbol)
    .trim()
    .toLocaleLowerCase(
      "de-DE"
    )
    .replace(/\s+/g, " ");
}


function shuffle(array) {
  const result = [
    ...array,
  ];

  for (
    let i =
      result.length - 1;
    i > 0;
    i--
  ) {
    const j =
      Math.floor(
        Math.random() *
          (i + 1)
      );

    [
      result[i],
      result[j],
    ] = [
      result[j],
      result[i],
    ];
  }

  return result;
}


// ====================================================
// AKTIVE KATEGORIEN AUFLÖSEN
// ====================================================

function resolveEnabledCategories(
  requestedCategories
) {
  if (
    !Array.isArray(
      requestedCategories
    )
  ) {
    return [
      ...DEFAULT_ENABLED_CATEGORIES,
    ];
  }

  const validCategories =
    requestedCategories.filter(
      (category) =>
        SYMBOL_CATEGORIES[
          category
        ]
    );

  if (
    validCategories.length ===
    0
  ) {
    return [
      ...DEFAULT_ENABLED_CATEGORIES,
    ];
  }

  return validCategories;
}


// ====================================================
// KATEGORIE-PLAN
// ====================================================
//
// Der Server verteilt die Kategorien selbst.
//
// Dadurch wird nicht allein darauf vertraut,
// dass die KI "abwechslungsreich" arbeitet.
// ====================================================

function createCategoryPlan(
  values,
  enabledCategories
) {
  let availableCategories =
    [];

  return values.map(
    (value) => {
      if (
        availableCategories
          .length === 0
      ) {
        availableCategories =
          shuffle(
            enabledCategories
          );
      }

      const category =
        availableCategories.pop();

      return {
        value:
          String(value),

        category,

        label:
          SYMBOL_CATEGORIES[
            category
          ].label,
      };
    }
  );
}


// ====================================================
// KI-AUFRUF
// ====================================================

async function askAIForSymbols(
  values,
  excludedSymbols = [],
  enabledCategories =
    DEFAULT_ENABLED_CATEGORIES,
  language = "de"
) {
  const categoryPlan =
    createCategoryPlan(
      values,
      enabledCategories
    );

  const categoryDescriptions =
    enabledCategories
      .map((key) => {
        const category =
          SYMBOL_CATEGORIES[
            key
          ];

        return (
          `${key}: ` +
          `${category.label} – ` +
          category.instruction
        );
      })
      .join("\n");

  const response =
    await openai.responses.create({
      model:
        "gpt-5.6-luna",

      input: [
        {
          role:
            "developer",

          content: `
Du erstellst Lernwert-Symbol-Listen für eine Lern- und Gedächtnis-App.

Ein Lernwert kann zum Beispiel sein:

- eine Zahl
- ein Buchstabe
- später auch ein mathematisches Zeichen
- ein physikalisches Zeichen
- ein chemisches Zeichen
- ein IT-Zeichen

Jedem Lernwert wird ein konkretes, bildlich leicht vorstellbares Merksymbol zugeordnet.

Ein "Symbol" bedeutet in dieser Aufgabe das bildhafte Merksymbol und NICHT den Lernwert selbst.

Beispiele:

47 → Tiger
A → Rakete
b → Kaktus

Ein gutes Merksymbol ist:

- konkret
- eindeutig
- bildlich leicht vorstellbar
- möglichst ein einzelnes Wort
- deutlich von anderen Merksymbolen verschieden

Geeignet sind zum Beispiel:

- Gegenstände
- Tiere
- Pflanzen
- Fahrzeuge
- Gebäude
- Werkzeuge
- Lebensmittel
- Musikinstrumente
- Kleidungsstücke
- Haushaltsgegenstände
- Personenarten und Berufe

Nicht geeignet sind abstrakte Begriffe wie:

- Glück
- Freiheit
- Wissen
- Mathematik
- Idee
- Hoffnung

Regeln:

- Keine Emojis.
- Keine abstrakten Begriffe.
- Möglichst ein Wort.
- Gewöhnliche Begriffe höchstens zwei Wörter.
- Jeder Begriff innerhalb der erzeugten Liste muss einzigartig sein.
- Verwende keinen Begriff aus "excludedSymbols".
- Vermeide auch sehr ähnliche Varianten ausgeschlossener Begriffe.
- Singular und Plural gelten nicht als ausreichend verschieden.
- Vermeide mehrere Varianten desselben Grundobjekts.

Beispiele für unerwünscht ähnliche Kombinationen:

Auto / Rennauto
Hund / Schäferhund
Schuh / Turnschuh
Lampe / Taschenlampe
Haus / Gartenhaus

SEHR WICHTIG:

Der Lernwert selbst soll das Merksymbol NICHT inhaltlich bestimmen.

Beispiele:

A soll nicht bevorzugt "Apfel" erhalten.
B soll nicht bevorzugt "Ball" erhalten.
0 soll nicht bevorzugt immer dasselbe typische Objekt erhalten.

Die Zuordnung soll überraschend, abwechslungsreich und möglichst zufällig sein.

Für jeden Lernwert wurde vom Server eine Kategorie vorgegeben.

Halte dich an diese Kategorie.

Erlaubte Kategorien:

${categoryDescriptions}

${getMnemonicLanguageInstruction(language)}

Gib exakt für jeden angeforderten Lernwert einen Eintrag zurück.
          `.trim(),
        },

        {
          role: "user",

          content:
            JSON.stringify({
              values:
                values.map(
                  String
                ),

              categoryPlan,

              excludedSymbols,

              task:
                "Erzeuge für jeden Lernwert genau ein konkretes, visuell starkes und deutlich unterscheidbares Merksymbol aus der vorgegebenen Kategorie.",
            }),
        },
      ],

      text: {
        format: {
          type:
            "json_schema",

          name:
            "value_symbols",

          strict: true,

          schema: {
            type: "object",

            additionalProperties:
              false,

            properties: {
              items: {
                type:
                  "array",

                items: {
                  type:
                    "object",

                  additionalProperties:
                    false,

                  properties: {
                    value: {
                      type:
                        "string",
                    },

                    symbol: {
                      type:
                        "string",
                    },
                  },

                  required: [
                    "value",
                    "symbol",
                  ],
                },
              },
            },

            required: [
              "items",
            ],
          },
        },
      },
    });

  const parsed =
    JSON.parse(
      response.output_text
    );

  const resultMap =
    new Map(
      parsed.items.map(
        (item) => [
          String(
            item.value
          ),

          String(
            item.symbol
          ).trim(),
        ]
      )
    );

  return values.map(
    (value) => {
      const stringValue =
        String(value);

      const symbol =
        resultMap.get(
          stringValue
        );

      if (!symbol) {
        throw new Error(
          `Kein Symbol für Lernwert ${stringValue} erhalten.`
        );
      }

      return {
        value:
          stringValue,

        symbol,
      };
    }
  );
}

async function askAIForMnemonicPair(
  openingValue,
  closingValue,
  excludedSymbols = [],
  enabledCategories =
    DEFAULT_ENABLED_CATEGORIES,
  language = "de"
) {

  const categoryDescriptions =
    enabledCategories
      .map((key) => {
        const category =
          SYMBOL_CATEGORIES[key];

        return (
          `${key}: ` +
          `${category.label} – ` +
          category.instruction
        );
      })
      .join("\n");

  const response =
    await openai.responses.create({
      // Hier denselben Modellnamen verwenden,
      // den du bereits in askAIForSymbols verwendest.
      model: "gpt-5.6-luna",

      input: [
        {
          role: "developer",

          content: `
Du erstellst zusammengehörige Merksymbol-Paare
für eine Lern- und Gedächtnis-App.

Erzeuge zwei verschiedene, aber klar
zusammengehörige bildhafte Begriffe.

Beispiele für die Art der Beziehung:

Schloss / Schlüssel
Nadel / Faden
Tasse / Untertasse
Brief / Briefkasten

Verwende diese Beispiele nicht bevorzugt.
Erzeuge abwechslungsreiche neue Paare.

Regeln:

- Beide Begriffe müssen konkret und bildlich
  vorstellbar sein.
- Keine abstrakten Begriffe.
- Keine Emojis.
- Möglichst jeweils ein Substantiv.
- Höchstens zwei Wörter.
- Die beiden Begriffe müssen verschieden sein.
- Sie sollen eine sofort verständliche Beziehung
  zueinander haben.
- Kein Begriff aus excludedSymbols.
- Keine bloßen Singular-/Pluralvarianten.
- Die Form oder Bedeutung der Klammer selbst
  soll das Merksymbol nicht bestimmen.
- openingValue und closingValue sind nur
  Lernwerte und keine inhaltliche Vorgabe.
  - Die beiden Begriffe müssen aus den
  folgenden erlaubten Kategorien stammen:

        ${categoryDescriptions}

${getMnemonicLanguageInstruction(language)}
          `.trim(),
        },

        {
          role: "user",

          content: JSON.stringify({
            openingValue,
            closingValue,
            excludedSymbols,

            task:
              "Erzeuge ein zusammengehöriges Paar aus zwei unterschiedlichen bildhaften Merksymbolen.",
          }),
        },
      ],

      text: {
        format: {
          type: "json_schema",
          name: "mnemonic_pair",
          strict: true,

          schema: {
            type: "object",
            additionalProperties: false,

            properties: {
              openingSymbol: {
                type: "string",
              },

              closingSymbol: {
                type: "string",
              },
            },

            required: [
              "openingSymbol",
              "closingSymbol",
            ],
          },
        },
      },
    });

  const parsed =
    JSON.parse(
      response.output_text
    );

  return {
    openingSymbol:
      String(
        parsed.openingSymbol
      ).trim(),

    closingSymbol:
      String(
        parsed.closingSymbol
      ).trim(),
  };
}

async function askAIForMnemonicPartner(
  fixedSymbol,
  missingValue,
  excludedSymbols = [],
  enabledCategories =
    DEFAULT_ENABLED_CATEGORIES,
  language = "de"
) {
  const categoryDescriptions =
    enabledCategories
      .map((key) => {
        const category =
          SYMBOL_CATEGORIES[key];

        return (
          `${key}: ` +
          `${category.label} – ` +
          category.instruction
        );
      })
      .join("\n");

  const response =
    await openai.responses.create({
      model: "gpt-5.6-luna",

      input: [
        {
          role: "developer",

          content: `
Du erstellst ein passendes Gegenstück
zu einem bereits vorhandenen Merksymbol.

Das vorhandene Merksymbol lautet:

${fixedSymbol}

Erzeuge genau ein anderes, konkretes,
bildlich leicht vorstellbares Merksymbol,
das eine sofort verständliche Beziehung
zu diesem Begriff hat.

Beispiele für die Art der Beziehung:

Schloss / Schlüssel
Nadel / Faden
Tasse / Untertasse
Brief / Briefkasten

Verwende diese Beispiele nicht bevorzugt.

Regeln:

- Das neue Symbol muss konkret und bildlich vorstellbar sein.
- Keine abstrakten Begriffe.
- Keine Emojis.
- Möglichst ein Substantiv.
- Höchstens zwei Wörter.
- Nicht identisch mit dem vorhandenen Symbol.
- Kein Begriff aus excludedSymbols.
- Keine bloße Singular-/Pluralvariante.
- Der Lernwert selbst soll das Symbol nicht bestimmen.
- Der Lernwert "${missingValue}" ist nur der zu lernende Wert.
- Verwende eine der erlaubten Kategorien:

${categoryDescriptions}

${getMnemonicLanguageInstruction(language)}
          `.trim(),
        },

        {
          role: "user",

          content:
            JSON.stringify({
              fixedSymbol,
              missingValue,
              excludedSymbols,

              task:
                "Erzeuge genau ein passendes bildhaftes Gegenstück.",
            }),
        },
      ],

      text: {
        format: {
          type: "json_schema",

          name:
            "mnemonic_partner",

          strict: true,

          schema: {
            type: "object",

            additionalProperties:
              false,

            properties: {
              symbol: {
                type: "string",
              },
            },

            required: [
              "symbol",
            ],
          },
        },
      },
    });

  const parsed =
    JSON.parse(
      response.output_text
    );

  return String(
    parsed.symbol
  ).trim();
}

async function generateUniqueMnemonicPair(
  openingValue,
  closingValue,
  excludedSymbols = [],
  requestedCategories,
  language = "de"
) {
  const enabledCategories =
    resolveEnabledCategories(
      requestedCategories
    );
  let currentExcludedSymbols = [
    ...excludedSymbols,
  ];

  const MAX_ATTEMPTS = 4;

  for (
    let attempt = 0;
    attempt < MAX_ATTEMPTS;
    attempt++
  ) {
    const pair =
      await askAIForMnemonicPair(
        openingValue,
        closingValue,
        currentExcludedSymbols,
        enabledCategories,
        language
      );

    const normalizedOpening =
      normalizeSymbol(
        pair.openingSymbol
      );

    const normalizedClosing =
      normalizeSymbol(
        pair.closingSymbol
      );

    const forbiddenSymbols =
      new Set(
        currentExcludedSymbols
          .map(normalizeSymbol)
          .filter(Boolean)
      );

    const valid =
      normalizedOpening &&
      normalizedClosing &&
      normalizedOpening !==
        normalizedClosing &&
      !forbiddenSymbols.has(
        normalizedOpening
      ) &&
      !forbiddenSymbols.has(
        normalizedClosing
      );

    if (valid) {
      return pair;
    }

    currentExcludedSymbols.push(
      pair.openingSymbol,
      pair.closingSymbol
    );
  }

  throw new Error(
    "Es konnte kein gültiges Merksymbol-Paar erzeugt werden."
  );
}

async function generateUniqueMnemonicPartner(
  fixedSymbol,
  missingValue,
  excludedSymbols = [],
  requestedCategories,
  language = "de"
) {
  const enabledCategories =
    resolveEnabledCategories(
      requestedCategories
    );

  let currentExcludedSymbols = [
    ...excludedSymbols,
  ];

  const normalizedFixed =
    normalizeSymbol(
      fixedSymbol
    );

  const MAX_ATTEMPTS = 4;

  for (
    let attempt = 0;
    attempt < MAX_ATTEMPTS;
    attempt++
  ) {
    const symbol =
      await askAIForMnemonicPartner(
        fixedSymbol,
        missingValue,
        currentExcludedSymbols,
        enabledCategories,
        language
      );

    const normalized =
      normalizeSymbol(
        symbol
      );

    const forbiddenSymbols =
      new Set(
        currentExcludedSymbols
          .map(normalizeSymbol)
          .filter(Boolean)
      );

    const valid =
      normalized &&
      normalized !==
        normalizedFixed &&
      !forbiddenSymbols.has(
        normalized
      );

    if (valid) {
      return symbol;
    }

    currentExcludedSymbols.push(
      symbol
    );
  }

  throw new Error(
    "Es konnte kein passendes Gegenstück erzeugt werden."
  );
}

// ====================================================
// EINEN EINDEUTIGEN BATCH GENERIEREN
// ====================================================

async function generateUniqueBatch(
  values,
  excludedSymbols = [],
  enabledCategories =
    DEFAULT_ENABLED_CATEGORIES,
  language = "de"
) {
  const acceptedItems =
    new Map();

  const forbiddenSymbols =
    new Set(
      excludedSymbols
        .map(
          normalizeSymbol
        )
        .filter(Boolean)
    );

  let currentExcludedSymbols =
    [
      ...excludedSymbols,
    ];

  let remainingValues = [
    ...values,
  ].map(String);

  const MAX_ATTEMPTS = 4;

  for (
    let attempt = 0;
    attempt <
      MAX_ATTEMPTS &&
    remainingValues.length >
      0;
    attempt++
  ) {
    const generatedItems =
      await askAIForSymbols(
        remainingValues,
        currentExcludedSymbols,
        enabledCategories,
        language
      );

    const retryValues =
      [];

    for (
      const item of
        generatedItems
    ) {
      const value =
        String(
          item.value
        );

      const symbol =
        String(
          item.symbol
        ).trim();

      const normalized =
        normalizeSymbol(
          symbol
        );

      if (
        !normalized ||
        forbiddenSymbols.has(
          normalized
        )
      ) {
        retryValues.push(
          value
        );

        continue;
      }

      acceptedItems.set(
        value,
        {
          value,
          symbol,
        }
      );

      forbiddenSymbols.add(
        normalized
      );

      currentExcludedSymbols.push(
        symbol
      );
    }

    remainingValues =
      retryValues;
  }

  if (
    remainingValues.length >
    0
  ) {
    throw new Error(
      `Keine eindeutigen Symbole für: ${remainingValues.join(
        ", "
      )}`
    );
  }

  return values.map(
    (value) => {
      const stringValue =
        String(value);

      const item =
        acceptedItems.get(
          stringValue
        );

      if (!item) {
        throw new Error(
          `Kein gültiges Symbol für ${stringValue}.`
        );
      }

      return item;
    }
  );
}


// ====================================================
// KOMPLETTE LISTE GENERIEREN
// ====================================================

function getListTemplate(
  subtype
) {
  const definition =
    LIST_DEFINITIONS[subtype];

  if (!definition) {
    throw new Error(
      `Unbekannter Listentyp: ${subtype}`
    );
  }

  return definition.values.map(
    (value) => {
      const stringValue =
        String(value);

      return {
        value: stringValue,

        ...(
          definition
            .metadataByValue?.[
              stringValue
            ] ?? {}
        ),
      };
    }
  );
}

async function generateFullList(
  subtype,
  excludedSymbols = [],
  requestedCategories,
  requestedValues,
  language = "de"
) {
  const definition =
    LIST_DEFINITIONS[
      subtype
    ];

  if (!definition) {
    throw new Error(
      `Unbekannter Listentyp: ${subtype}`
    );
  }

  const allowedValues =
    definition.values.map(
      String
    );

  const allowedValueSet =
    new Set(
      allowedValues
    );

  let values =
    allowedValues;

  if (
    Array.isArray(
      requestedValues
    )
  ) {
    const normalizedRequested =
      Array.from(
        new Set(
          requestedValues.map(
            String
          )
        )
      );

    const invalidValues =
      normalizedRequested.filter(
        (value) =>
          !allowedValueSet.has(
            value
          )
      );

    if (
      invalidValues.length > 0
    ) {
      throw new Error(
        `Ungültige Lernwerte: ${invalidValues.join(
          ", "
        )}`
      );
    }

    values =
      normalizedRequested;
  }

  const enabledCategories =
    resolveEnabledCategories(
      requestedCategories
    );

  const batchSize =
    BATCH_SIZES[
      subtype
    ] ?? 20;

  const completeList = [];

  let runningExcludedSymbols =
    [
      ...excludedSymbols,
    ];

  for (
    let start = 0;
    start <
      values.length;
    start += batchSize
  ) {
    const batchValues =
      values.slice(
        start,
        start +
          batchSize
      );

    console.log(
      `Generiere ${batchValues[0]} bis ${
        batchValues[
          batchValues.length -
            1
        ]
      }`
    );

    const batchItems =
      await generateUniqueBatch(
        batchValues,
        runningExcludedSymbols,
        enabledCategories,
        language
      );

    completeList.push(
      ...batchItems
    );

    runningExcludedSymbols.push(
      ...batchItems.map(
        (item) =>
          item.symbol
      )
    );
  }

  return completeList.map(
    (item) => ({
      ...item,

      ...(
        definition
          .metadataByValue?.[
            item.value
          ] ?? {}
      ),
    })
  );
}


// ====================================================
// KOMPLETTE LISTE GENERIEREN
// ====================================================

app.get(
  "/api/lists/:subtype/template",

  (req, res) => {
    try {
      const subtype =
        req.params.subtype;

      if (
        !LIST_DEFINITIONS[
          subtype
        ]
      ) {
        return res
          .status(400)
          .json({
            error:
              "Unbekannter Listentyp.",
          });
      }

      res.json({
        subtype,

        items:
          getListTemplate(
            subtype
          ),
      });
    } catch (error) {
      console.error(
        "TEMPLATE ERROR:",
        error
      );

      res
        .status(500)
        .json({
          error:
            "Die leere Liste konnte nicht geladen werden.",
        });
    }
  }
);

app.post(
  "/api/symbols/generate",

  async (req, res) => {
    try {
      // Aktuelles Frontend sendet noch "mode".
      // "subtype" wird bereits zusätzlich unterstützt,
      // damit wir später sauber darauf umstellen können.
      const subtype =
        req.body.subtype ??
        req.body.mode;

      const {
        excludedSymbols = [],
        enabledCategories,
        values,
        language: requestedLanguage,
      } = req.body;

      if (
        !LIST_DEFINITIONS[
          subtype
        ]
      ) {
        return res
          .status(400)
          .json({
            error:
              "Unbekannter Listentyp.",
          });
      }

      const items =
        await generateFullList(
          subtype,
          excludedSymbols,
          enabledCategories,
          values,
          normalizeMnemonicLanguage(requestedLanguage)
        );

      res.json({
        mode: subtype,
        subtype,
        items,
      });
    } catch (error) {
      console.error(
        "GENERATE ERROR:",
        error
      );

      res
        .status(500)
        .json({
          error:
            "Die Symbol-Liste konnte nicht generiert werden.",
        });
    }
  }
);

app.post(
  "/api/symbols/generate-pair-partner",

  async (req, res) => {
    try {
      const {
        fixedSymbol,
        missingValue,
        existingSymbols = [],
        enabledCategories,
        language: requestedLanguage,
      } = req.body;

      if (
        !String(
          fixedSymbol ?? ""
        ).trim() ||
        !String(
          missingValue ?? ""
        ).trim()
      ) {
        return res
          .status(400)
          .json({
            error:
              "Ungültiges Merksymbol-Paar.",
          });
      }

      const symbol =
        await generateUniqueMnemonicPartner(
          String(fixedSymbol),
          String(missingValue),
          existingSymbols,
          enabledCategories,
          normalizeMnemonicLanguage(requestedLanguage)
        );

      res.json({
        symbol,
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        error:
          "Das passende Gegenstück konnte nicht erstellt werden.",
      });
    }
  }
);

app.post(
  "/api/symbols/generate-pair",
  async (req, res) => {
    try {
      const {
        openingValue,
        closingValue,
        existingSymbols = [],
        enabledCategories,
        language: requestedLanguage,
      } = req.body;

      if (
        openingValue === undefined ||
        closingValue === undefined ||
        String(
          openingValue
        ).trim() === "" ||
        String(
          closingValue
        ).trim() === ""
      ) {
        return res
          .status(400)
          .json({
            error:
              "Ungültiges Zeichenpaar.",
          });
      }

      const pair =
        await generateUniqueMnemonicPair(
          String(openingValue),
          String(closingValue),
          existingSymbols,
          enabledCategories,
          normalizeMnemonicLanguage(requestedLanguage)
        );

      res.json(pair);
    } catch (error) {
      console.error(error);

      res.status(500).json({
        error:
          "Das Merksymbol-Paar konnte nicht erstellt werden.",
      });
    }
  }
);

// ====================================================
// EIN SYMBOL NEU GENERIEREN
// ====================================================

app.post(
  "/api/symbols/regenerate",

  async (req, res) => {
    try {
      const {
        value,
        existingSymbols = [],
        enabledCategories,
        language: requestedLanguage,
      } = req.body;

      if (
        value ===
          undefined ||
        String(value).trim() ===
          ""
      ) {
        return res
          .status(400)
          .json({
            error:
              "Ungültiger Lernwert.",
          });
      }

      const categories =
        resolveEnabledCategories(
          enabledCategories
        );

      const result =
        await generateUniqueBatch(
          [
            String(value),
          ],
          existingSymbols,
          categories,
          normalizeMnemonicLanguage(requestedLanguage)
        );

      res.json(
        result[0]
      );
    } catch (error) {
      console.error(
        "REGENERATE ERROR:",
        error
      );

      res
        .status(500)
        .json({
          error:
            "Es konnte kein neues Symbol generiert werden.",
        });
    }
  }
);


// ====================================================
// MAJOR SYSTEM: separate suggestions, no inheritance and no normal-list mutation.
// Every result is merely a suggestion; phonetic approval happens in the app (M5).
// ====================================================
app.post("/api/major/generate", async (req, res) => {
  let request;
  try {
    request = parseMajorGenerationRequest(req.body);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const forbidden = new Set(request.excludedSymbols.map(majorWordKey).filter(Boolean));

  // Primary-language words come first. The fallback language is consulted
  // only for still-uncovered numbers, not used to overwrite a German option.
  const primary = findMajorDictionaryCandidatePools(request, forbidden);
  const items = [...primary.items];
  const remaining = primary.missing;
  if (request.secondaryLanguage && remaining.length) {
    const fallback = findMajorDictionaryCandidatePools({
      language: request.secondaryLanguage, digits: request.secondaryDigits, values: remaining,
    }, forbidden);
    items.push(...fallback.items);
  }

  // No external fallback: uncovered values are returned as unfilled.
  const withCandidates = new Set(items.map((item) => item.value));
  return res.json({
    items, unfilled: request.values.map(String).filter((v) => !withCandidates.has(v)),
    diagnostics: {
      dictionaryCandidates: items.filter((item) => item.source === "dictionary").length,
      // Legacy diagnostic fields retained for older clients.
      aiCandidates: 0,
      aiCalls: 0,
    },
  });
});


// ====================================================
// HEALTH CHECK
// ====================================================

app.get(
  "/api/health",

  (req, res) => {
    res.json({
      ok: true,

      supportedLists:
        Object.keys(
          LIST_DEFINITIONS
        ),
    });
  }
);


// ====================================================
// SERVER STARTEN
// ====================================================

app.listen(
  PORT,
  () => {
    console.log(
      `AI-Server läuft unter http://localhost:${PORT}`
    );

    console.log(
      "Unterstützte Listen:",
      Object.keys(
        LIST_DEFINITIONS
      ).join(", ")
    );
  }
);