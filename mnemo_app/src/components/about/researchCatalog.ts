/**
 * Curated, source-linked summaries; not a systematic review or proof of Mnemo's efficacy.
 * Each item points to a real publication page (DOI or publisher/repository).
 * Shared papers may intentionally appear in more than one method category.
 */
export type Localized = { de: string; en: string };
export type ResearchStudy = {
  id: string;
  authors: string;
  year: number;
  title: string;
  publication: string;
  url: string;
  result: Localized;
};
export type ResearchCategory = { id: string; name: Localized; studies: readonly string[] };

export const RESEARCH_CATALOG: readonly ResearchStudy[] = [
  {
    id: "bower-clark-1969", authors: "Bower & Clark", year: 1969,
    title: "Narrative stories as mediators for serial learning",
    publication: "Psychonomic Science, 14, 181–182", url: "https://doi.org/10.3758/BF03332778",
    result: {
      de: "Zu Geschichten verknüpfte Wörter wurden später deutlich besser erinnert: median 93 % gegenüber 13 % in der Kontrollgruppe.",
      en: "Words linked into stories were recalled far better later: median recall was 93% versus 13% in the control group.",
    },
  },
  {
    id: "borges-1976", authors: "Borges, Arnold & McClure", year: 1976,
    title: "Effect of mnemonic encoding techniques on immediate and delayed serial learning",
    publication: "Psychological Reports, 38, 915–921", url: "https://doi.org/10.2466/pr0.1976.38.3.915",
    result: {
      de: "Im verzögerten Test nahm die Erinnerungsleistung mit der Story-Methode weniger ab als in den Vergleichsgruppen; unmittelbar gab es keine signifikanten Unterschiede.",
      en: "On a delayed test, recall declined less with the story method than in comparison groups; immediate recall did not differ significantly.",
    },
  },
  {
    id: "kluger-2022", authors: "Kluger et al.", year: 2022,
    title: "Mnemonic scaffolds vary in effectiveness for serial recall",
    publication: "Memory, 30, 869–894", url: "https://doi.org/10.1080/09658211.2022.2052322",
    result: {
      de: "Vertraute persönliche Geschichten halfen beim geordneten Erinnern gegenüber einer Kontrollbedingung; Loci und Körperanker waren im Vergleich besonders wirksam.",
      en: "Familiar autobiographical stories improved ordered recall over a control condition; loci and body-based anchors performed particularly well.",
    },
  },
  {
    id: "miller-1956", authors: "Miller", year: 1956,
    title: "The magical number seven, plus or minus two: Some limits on our capacity for processing information",
    publication: "Psychological Review, 63, 81–97", url: "https://doi.org/10.1037/h0043158",
    result: {
      de: "Die grundlegende Arbeit erläuterte, wie Rekodierung und das Bündeln von Informationen Verarbeitungsgrenzen umgehen können; sie belegt keine universelle Grenze von genau sieben Chunks.",
      en: "This influential paper discussed how recoding and grouping information can overcome processing bottlenecks; it did not establish a universal seven-chunk limit.",
    },
  },
  {
    id: "ericsson-1980", authors: "Ericsson, Chase & Faloon", year: 1980,
    title: "Acquisition of a memory skill",
    publication: "Science, 208, 1181–1182", url: "https://doi.org/10.1126/science.7375930",
    result: {
      de: "Ein Teilnehmer steigerte seine Zahlenspanne mit intensiv trainierten, bedeutungsvollen Gruppierungen von sieben auf 79 Ziffern.",
      en: "With intensive practice using meaningful digit groupings, one participant increased his digit span from seven to 79 digits.",
    },
  },
  {
    id: "mathy-2012", authors: "Mathy & Feldman", year: 2012,
    title: "What's magic about magic numbers? Chunking and data compression in short-term memory",
    publication: "Cognition, 122, 346–362", url: "https://doi.org/10.1016/j.cognition.2011.11.003",
    result: {
      de: "Komprimierbare Zahlenfolgen konnten effizienter erinnert werden; die Leistung hing vom Informationsgehalt nach der Bündelung ab.",
      en: "More compressible digit sequences were recalled more efficiently; performance depended on information content after grouping.",
    },
  },
  {
    id: "bower-1970", authors: "Bower", year: 1970,
    title: "Imagery as a relational organizer in associative learning",
    publication: "Journal of Verbal Learning and Verbal Behavior, 9, 529–533", url: "https://doi.org/10.1016/S0022-5371(70)80096-2",
    result: {
      de: "Wortpaare wurden am besten erinnert, wenn ihre Begriffe in einer gemeinsamen, interaktiven Vorstellung verbunden waren.",
      en: "Paired words were recalled best when both terms interacted in a single imagined scene.",
    },
  },
  {
    id: "wollen-1971", authors: "Wollen & Lowry", year: 1971,
    title: "Effects of imagery on paired-associate learning",
    publication: "Journal of Verbal Learning and Verbal Behavior, 10, 276–284", url: "https://doi.org/10.1016/S0022-5371(71)80055-5",
    result: {
      de: "Bilder, in denen beide Begriffe eines Wortpaares miteinander interagierten, verbesserten das Lernen gegenüber Bildern ohne diese Verbindung.",
      en: "Images showing the two words interacting improved paired-associate learning compared with images without that interaction.",
    },
  },
  {
    id: "paivio-1967", authors: "Paivio", year: 1967,
    title: "Paired-associate learning and free recall of nouns as a function of concreteness, specificity, imagery, and meaningfulness",
    publication: "Psychological Reports, 20, 239–245", url: "https://doi.org/10.2466/pr0.1967.20.1.239",
    result: {
      de: "Konkrete und bildlich gut vorstellbare Begriffe zeigten beim assoziativen Lernen und freien Abruf Vorteile, abhängig von ihrer Rolle im Wortpaar.",
      en: "Concrete, imageable words supported paired-associate learning and free recall, with effects depending on their role in the pair.",
    },
  },
  {
    id: "postman-1978", authors: "Postman", year: 1978,
    title: "Picture-word differences in the acquisition and retention of paired associates",
    publication: "Journal of Experimental Psychology: Human Learning and Memory, 4, 146–157", url: "https://pubmed.ncbi.nlm.nih.gov/632757/",
    result: {
      de: "Bild- und Wortpaare konnten längerfristig gelernt werden; die Unterschiede hingen davon ab, ob Bilder als Reiz oder Antwort dienten.",
      en: "Picture–word associations could be retained over time; differences depended on whether pictures served as cues or responses.",
    },
  },
  {
    id: "dresler-2017", authors: "Dresler et al.", year: 2017,
    title: "Mnemonic training reshapes brain networks to support superior memory",
    publication: "Neuron, 93, 1227–1235.e6", url: "https://doi.org/10.1016/j.neuron.2017.02.003",
    result: {
      de: "Sechs Wochen Loci-Training verbesserten den Wortabruf und gingen mit Veränderungen funktioneller Hirnnetzwerke einher; Effekte waren noch Monate später messbar.",
      en: "Six weeks of loci training improved word recall and altered functional brain networks, with effects still detectable months later.",
    },
  },
  {
    id: "ondrej-2025", authors: "Ondřej", year: 2025,
    title: "The method of loci in the context of psychological research: A systematic review and meta-analysis",
    publication: "British Journal of Psychology, 116, 930–986", url: "https://doi.org/10.1111/bjop.12799",
    result: {
      de: "Die Metaanalyse fand einen großen mittleren Effekt auf den unmittelbaren geordneten Abruf (d = 0,88); die Evidenzqualität war jedoch niedrig bis sehr niedrig.",
      en: "The meta-analysis found a large average effect on immediate ordered recall (d = 0.88), but rated the evidence quality low to very low.",
    },
  },
  {
    id: "dunlosky-2013", authors: "Dunlosky et al.", year: 2013,
    title: "Improving students' learning with effective learning techniques",
    publication: "Psychological Science in the Public Interest, 14, 4–58", url: "https://doi.org/10.1177/1529100612453266",
    result: {
      de: "Die Forschungsübersicht bewertete Übungstests und verteiltes Lernen besonders positiv; für die Schlüsselwortmethode war die übergreifende Evidenz begrenzter.",
      en: "The review rated practice testing and distributed practice highly; the overall evidence for the keyword mnemonic was more limited.",
    },
  },
  {
    id: "paivio-1973", authors: "Paivio & Csapo", year: 1973,
    title: "Picture superiority in free recall: Imagery or dual coding?",
    publication: "Cognitive Psychology, 5, 176–206", url: "https://doi.org/10.1016/0010-0285(73)90032-7",
    result: {
      de: "Die Experimente untersuchten den Bildüberlegenheitseffekt und die Rolle bildhafter sowie sprachlicher Kodierung beim freien Erinnern.",
      en: "The experiments investigated the picture-superiority effect and the roles of visual imagery and verbal coding in free recall.",
    },
  },
  {
    id: "wammes-2016", authors: "Wammes, Meade & Fernandes", year: 2016,
    title: "The drawing effect: Evidence for reliable and robust memory benefits in free recall",
    publication: "Quarterly Journal of Experimental Psychology, 69, 1752–1776", url: "https://doi.org/10.1080/17470218.2015.1094494",
    result: {
      de: "Selbst angefertigte Zeichnungen führten in mehreren Experimenten zu besserem freiem Erinnern als das Aufschreiben von Wörtern.",
      en: "In multiple experiments, drawing to-be-remembered information improved free recall compared with writing words.",
    },
  },
  {
    id: "roediger-2006", authors: "Roediger & Karpicke", year: 2006,
    title: "Test-enhanced learning: Taking memory tests improves long-term retention",
    publication: "Psychological Science, 17, 249–255", url: "https://doi.org/10.1111/j.1467-9280.2006.01693.x",
    result: {
      de: "Aktive Erinnerungstests verbesserten das längerfristige Behalten von Lerntexten stärker als wiederholtes Lesen.",
      en: "Retrieval tests improved longer-term retention of prose passages compared with repeated reading.",
    },
  },
  {
    id: "karpicke-2008", authors: "Karpicke & Roediger", year: 2008,
    title: "The critical importance of retrieval for learning",
    publication: "Science, 319, 966–968", url: "https://doi.org/10.1126/science.1152408",
    result: {
      de: "Wiederholter aktiver Abruf verbesserte das langfristige Behalten fremdsprachiger Vokabeln deutlich.",
      en: "Repeated retrieval substantially improved long-term retention of foreign-language vocabulary.",
    },
  },
  {
    id: "goncalves-2025", authors: "Gonçalves, Muniz & Jaeger", year: 2025,
    title: "Retrieval practice versus elaborative encoding: A systematic and meta-analytic review",
    publication: "Educational Psychology Review, 37, article 100", url: "https://doi.org/10.1007/s10648-025-10076-6",
    result: {
      de: "Gegenüber elaborativen Lernstrategien ergab sich ein kleiner mittlerer Abrufvorteil; Feedback beeinflusste das Ergebnis wesentlich.",
      en: "Retrieval showed a small average advantage over elaborative strategies, strongly influenced by corrective feedback.",
    },
  },
  {
    id: "donoghue-2021", authors: "Donoghue & Hattie", year: 2021,
    title: "A meta-analysis of ten learning techniques",
    publication: "Frontiers in Education, 6, article 581216", url: "https://doi.org/10.3389/feduc.2021.581216",
    result: {
      de: "Die Metaanalyse bewertete verteiltes Lernen und Übungstests als besonders wirksam unter den untersuchten Lerntechniken.",
      en: "The meta-analysis identified distributed practice and practice testing as especially effective among the techniques studied.",
    },
  },
  {
    id: "cepeda-2006", authors: "Cepeda et al.", year: 2006,
    title: "Distributed practice in verbal recall tasks: A review and quantitative synthesis",
    publication: "Psychological Bulletin, 132, 354–380", url: "https://doi.org/10.1037/0033-2909.132.3.354",
    result: {
      de: "Eine Synthese von 317 Experimenten stützte den Vorteil zeitlich verteilter Lernphasen; geeignete Abstände hängen von der gewünschten Behaltensdauer ab.",
      en: "A synthesis of 317 experiments supported spaced learning; useful intervals depend on the desired retention duration.",
    },
  },
  {
    id: "cepeda-2008", authors: "Cepeda et al.", year: 2008,
    title: "Spacing effects in learning: A temporal ridgeline of optimal retention",
    publication: "Psychological Science, 19, 1095–1102", url: "https://doi.org/10.1111/j.1467-9280.2008.02209.x",
    result: {
      de: "Bei mehr als 1.350 Personen unterstützten abgestimmte Abstände zwischen Lernphasen das langfristige Erinnern; das optimale Intervall hing vom Testzeitpunkt ab.",
      en: "In over 1,350 participants, appropriately spaced study sessions supported long-term recall; optimal spacing depended on the final test delay.",
    },
  },
  {
    id: "ruitenburg-2026", authors: "Ruitenburg et al.", year: 2026,
    title: "A meta-analysis of the effectiveness and boundary conditions of retrieval practice, distributed practice, and interleaved practice in authentic school classrooms",
    publication: "Educational Psychology Review, 38, article 137", url: "https://doi.org/10.1007/s10648-026-10225-5",
    result: {
      de: "In 53 Unterrichtsstudien zeigten sich durchschnittliche Vorteile für Abrufübungen (g = 0,37) und verteiltes Lernen (g = 0,20).",
      en: "Across 53 classroom studies, retrieval practice (g = 0.37) and distributed practice (g = 0.20) showed average benefits.",
    },
  },
  {
    id: "pan-2023", authors: "Pan et al.", year: 2023,
    title: "Mnemonic-trained brain tuning to a regular odd-even pattern subserves digit memory in children",
    publication: "npj Science of Learning, 8, article 27", url: "https://doi.org/10.1038/s41539-023-00177-8",
    result: {
      de: "Nach 22 Tagen Training mit 100 festen Zahl-Bild-Zuordnungen verbesserten Kinder ihre Zahlen-Gedächtnisleistung; die Übertragung auf andere Aufgaben blieb begrenzt.",
      en: "After 22 days of training with 100 fixed digit–image associations, children's digit memory improved, with limited transfer to other tasks.",
    },
  },
  {
    id: "hu-ericsson-2012", authors: "Hu & Ericsson", year: 2012,
    title: "Memorization and recall of very long lists accounted for within the Long-Term Working Memory framework",
    publication: "Cognitive Psychology, 64, 235–266", url: "https://doi.org/10.1016/j.cogpsych.2012.01.001",
    result: {
      de: "Eine Expertenuntersuchung zeigte, wie feste Zahlkodierungen und Geschichten das Einprägen und gezielte Abrufen von 300 Ziffern stützten.",
      en: "A case study showed how an expert used fixed digit encodings and stories to memorize and selectively retrieve 300 digits.",
    },
  },
  {
    id: "hu-2009", authors: "Hu et al.", year: 2009,
    title: "Superior self-paced memorization of digits in spite of a normal digit span: The structure of a memorist's skill",
    publication: "Journal of Experimental Psychology: Learning, Memory, and Cognition, 35, 1426–1442", url: "https://doi.org/10.1037/a0017395",
    result: {
      de: "Ein Gedächtnisexperte erreichte außergewöhnliche Zahlenlernleistungen trotz normaler unmittelbarer Zahlenspanne – mithilfe spezialisierter Strategien und umfangreicher Übung.",
      en: "An expert achieved extraordinary digit memorization despite an ordinary immediate digit span, using specialized strategies and extensive practice.",
    },
  },
  {
    id: "yin-2015", authors: "Yin et al.", year: 2015,
    title: "Neural evidence for the use of digit-image mnemonic in a superior memorist: An fMRI study",
    publication: "Frontiers in Human Neuroscience, 9, article 109", url: "https://doi.org/10.3389/fnhum.2015.00109",
    result: {
      de: "Bei einem Zahlen-Gedächtnisexperten zeigten Hirnscans besondere Aktivierungsmuster beim Einsatz fester Zahl-Bild-Kodierungen.",
      en: "Brain imaging identified distinctive activity patterns in an expert using fixed digit–image mnemonic representations.",
    },
  },
  {
    id: "pan-2017", authors: "Pan et al.", year: 2017,
    title: "ERPs and oscillations during encoding predict retrieval of digit memory in superior mnemonists",
    publication: "Brain and Cognition, 117, 17–25", url: "https://doi.org/10.1016/j.bandc.2017.06.012",
    result: {
      de: "Gedächtnissportler mit Zahl-Bild-Kodierung erinnerten Zahlenfolgen besser als Kontrollen; EEG-Muster während der Kodierung hingen mit dem Abruf zusammen.",
      en: "Memory athletes using digit–image coding recalled number sequences better than controls; encoding-phase EEG signals predicted later recall.",
    },
  },
  {
    id: "roberts-2025", authors: "Roberts, Tran & Fernandes", year: 2025,
    title: "Symbolism itself does not improve memory for elements on the periodic table",
    publication: "Scientific Reports, 15", url: "https://doi.org/10.1038/s41598-025-87612-5",
    result: {
      de: "Personen mit Chemiekenntnissen erinnerten Elementsymbole und Elementnamen ähnlich gut; Symbole allein brachten keinen generellen Gedächtnisvorteil.",
      en: "Chemistry-trained participants recalled element symbols and names similarly well; symbols alone did not produce a general memory advantage.",
    },
  },
  {
    id: "roediger-1980", authors: "Roediger", year: 1980,
    title: "The effectiveness of four mnemonics in ordering recall",
    publication: "Journal of Experimental Psychology: Human Learning and Memory, 6, 558–567", url: "https://doi.org/10.1037/0278-7393.6.5.558",
    result: {
      de: "Loci- und Peg-System gehörten beim Erinnern von Wortlisten in der korrekten Reihenfolge zu den wirksamsten getesteten Techniken.",
      en: "The loci and peg systems were among the most effective tested techniques for recalling word lists in the correct order.",
    },
  },
  {
    id: "legge-2012", authors: "Legge et al.", year: 2012,
    title: "Building a memory palace in minutes: Equivalent memory performance using virtual versus conventional environments with the Method of Loci",
    publication: "Acta Psychologica, 141, 380–390", url: "https://doi.org/10.1016/j.actpsy.2012.09.002",
    result: {
      de: "Kurz zuvor erlernte virtuelle Gedächtnispaläste unterstützten das geordnete Erinnern vergleichbar gut wie vertraute reale Orte.",
      en: "Recently learned virtual memory palaces supported ordered recall about as well as familiar real-world environments.",
    },
  },
  {
    id: "hill-1997", authors: "Hill, R. D., Campbell, B. W., Foxley, D., & Lindsay, S.", year: 1997,
    title: "Effectiveness of the number-consonant mnemonic for retention of numeric material in community-dwelling older adults",
    publication: "Experimental Aging Research, 23(3), 275–286 (DOI 10.1080/03610739708254284)", url: "https://pubmed.ncbi.nlm.nih.gov/9248820/",
    result: {
      de: "Bei 36 selbstständig lebenden Erwachsenen ab 60 Jahren zeigte sich direkt nach dem Training kein Unterschied zwischen den Gruppen. Beim Erinnern von Zahlenmaterial hatte die Gruppe mit Zahl-Konsonanten-Training nach drei Tagen einen kleinen und nach sieben Tagen einen statistisch signifikanten Vorteil.",
      en: "Among 36 community-dwelling adults aged 60 or older, there was no between-group difference at the immediate posttest. The number-consonant training group showed a modest advantage in recalling numerical material after three days and a statistically significant advantage after seven days.",
    },
  },
  {
    id: "patton-lantzy-1987", authors: "Patton & Lantzy", year: 1987,
    title: "Testing the limits of the phonetic mnemonic system",
    publication: "Applied Cognitive Psychology, 1, 263-271", url: "https://doi.org/10.1002/acp.2350010405",
    result: {
      de: "Im ersten Experiment zeigte sich gegenüber den Kontrollgruppen kein Vorteil. Im zweiten erinnerte sich die trainierte Gruppe nach intensiverem Training und mit mehr Abrufzeit besser. Der Beitrag der einzelnen Änderungen bleibt offen. Im dritten Experiment erinnerten sich Teilnehmende, die unter den getesteten Bedingungen eigene Merkwörter bildeten, schlechter als die Kontrollgruppen.",
      en: "The first experiment found no advantage over controls. In the second, the trained group recalled more after more intensive training and with more time for recall. The contribution of each change remains unclear. In the third experiment, participants who generated their own mnemonic keywords recalled less than controls under the conditions tested.",
    },
  },
  {
    id: "wagner-2021", authors: "Wagner et al.", year: 2021,
    title: "Durable memories and efficient neural coding through mnemonic training using the method of loci",
    publication: "Science Advances, 7, eabc7606", url: "https://doi.org/10.1126/sciadv.abc7606",
    result: {
      de: "Loci-Training förderte länger anhaltende Erinnerungen und ging mit veränderten Hirnaktivierungsmustern und Gedächtniskonsolidierung einher.",
      en: "Loci training supported longer-lasting memories and was associated with changes in neural activation and consolidation.",
    },
  },
] as const;

export const RESEARCH_CATEGORIES: readonly ResearchCategory[] = [
  { id: "story", name: { de: "Story-Methode", en: "Story Method" }, studies: ["bower-clark-1969", "borges-1976", "kluger-2022"] },
  { id: "chunking", name: { de: "Chunking", en: "Chunking" }, studies: ["miller-1956", "ericsson-1980", "mathy-2012"] },
  { id: "association", name: { de: "Assoziatives Lernen", en: "Associative Learning" }, studies: ["bower-1970", "wollen-1971"] },
  { id: "pairs", name: { de: "Paired-Associate Learning", en: "Paired-Associate Learning" }, studies: ["paivio-1967", "postman-1978"] },
  { id: "mnemonics", name: { de: "Mnemotechniken allgemein", en: "Mnemonics in General" }, studies: ["dresler-2017", "ondrej-2025", "dunlosky-2013"] },
  { id: "visual", name: { de: "Visuelle Kodierung", en: "Visual Encoding" }, studies: ["paivio-1973", "wammes-2016"] },
  { id: "recall", name: { de: "Active Recall", en: "Active Recall" }, studies: ["roediger-2006", "karpicke-2008", "goncalves-2025", "donoghue-2021"] },
  { id: "spacing", name: { de: "Spaced Repetition", en: "Spaced Repetition" }, studies: ["cepeda-2006", "cepeda-2008", "ruitenburg-2026"] },
  { id: "digitImage", name: { de: "Zahl-Bild-Kodierung", en: "Digit–Image Mnemonics" }, studies: ["pan-2023", "hu-ericsson-2012", "hu-2009", "yin-2015", "pan-2017", "roberts-2025"] },
  { id: "majorSystem", name: { de: "Major-System / Phonetische Zahlenkodierung", en: "Major System / Phonetic Number Encoding" }, studies: ["hill-1997", "patton-lantzy-1987"] },
  { id: "loci", name: { de: "Loci-Methode (Gedächtnispalast)", en: "Method of Loci (Memory Palace)" }, studies: ["roediger-1980", "legge-2012", "dresler-2017", "wagner-2021", "kluger-2022", "ondrej-2025"] },
] as const;

/** Shortlist of mechanistic and digit-image papers most relevant to Mnemo. */
export const MNEMO_RELEVANT_STUDY_IDS = [
  "pan-2023", "hu-ericsson-2012", "pan-2017", "bower-1970",
  "paivio-1967", "roediger-1980", "legge-2012", "dresler-2017",
] as const;
