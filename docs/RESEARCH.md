# Research

**Mnemo | Scientific foundations, evidence and research direction**

Application baseline: `v1.0.1`. This document is a research-informed rationale and narrative evidence review, not a report of measured Mnemo efficacy. See [Learning Methods](LEARNING_METHODS.md), the [README](../README.md) and the [roadmap](ROADMAP.md) for related project context.

## Summary

- Retrieval practice and distributed practice have broad empirical support for retention of specified learning material. They motivate the planned Training mode, not a particular validated scheduler.
- Associative imagery, phonetic encoding, digit-image mnemonics and ordered mnemonic scaffolds have task-specific empirical precedents. Training effort, comparator quality, uncertainty and transfer constrain extrapolation to Mnemo.
- Narrative and spatial strategies motivate Dreamscapes, which remains a planned mode and requires separate evaluation.
- The proposed initial research direction compares learning a defined scientific list with and without acquired mnemonic associations, while accounting for active practice and total time. The first pilot is intended to assess feasibility rather than establish definitive efficacy.

## Contents

- [Scope and review approach](#scope-and-review-approach)
- [Associative learning and mental imagery](#associative-learning-and-mental-imagery)
- [Classical peg-word mnemonics](#classical-peg-word-mnemonics)
- [Digit-image mnemonics](#digit-image-mnemonics)
- [The Major System and provided code words](#the-major-system-and-provided-code-words)
- [Self-generation and personalisation](#self-generation-and-personalisation)
- [Transfer to non-numerical learning lists](#transfer-to-non-numerical-learning-lists)
- [Chunking and numerical recoding](#chunking-and-numerical-recoding)
- [Narrative and associative linking](#narrative-and-associative-linking)
- [Method of loci: quantitative evidence](#method-of-loci-quantitative-evidence)
- [Flexible spatial and non-spatial scaffolds](#flexible-spatial-and-non-spatial-scaffolds)
- [Training, durability and neural correlates](#training-durability-and-neural-correlates)
- [Retrieval practice: primary experiments](#retrieval-practice-primary-experiments)
- [Distributed practice and the timing of review](#distributed-practice-and-the-timing-of-review)
- [Combining the principles: spaced retrieval and successive relearning](#combining-the-principles-spaced-retrieval-and-successive-relearning)
- [Evidence syntheses and educational relevance](#evidence-syntheses-and-educational-relevance)
- [Feedback, comparator choice and transfer](#feedback-comparator-choice-and-transfer)
- [Mnemonics in scientific learning](#mnemonics-in-scientific-learning)
- [Comparative evidence assessment](#comparative-evidence-assessment)
- [Reconciling findings without overstating them](#reconciling-findings-without-overstating-them)
- [Limitations and safeguards for future claims](#limitations-and-safeguards-for-future-claims)
- [Claims policy for README, applications and presentations](#claims-policy-for-readme-applications-and-presentations)
- [Implications for planned Training and Dreamscapes](#implications-for-planned-training-and-dreamscapes)
- [Research objective and candidate questions](#research-objective-and-candidate-questions)
- [Recommended first research direction: one bounded scientific learning list](#recommended-first-research-direction-one-bounded-scientific-learning-list)
- [Outcomes and interpretation](#outcomes-and-interpretation)
- [Reuse, cost and competing hypotheses](#reuse-cost-and-competing-hypotheses)
- [Research requirements for later development](#research-requirements-for-later-development)
- [Proposed scientific positioning and decisions deferred](#proposed-scientific-positioning-and-decisions-deferred)
- [Reference register](#reference-register)

## Scope and review approach

This document presents a targeted narrative review of scientific research relevant to Mnemo and a candidate research agenda. The application baseline is `v1.0.1` (commit `8035534`). Symbol Lists is implemented; Training and Dreamscapes are planned. No controlled empirical evaluation of Mnemo itself has been completed. The [learning methods document](LEARNING_METHODS.md) defines the terms and gives practical examples.

The review began with the application research catalogue and README references, supplemented by targeted searches on 30 November 2026 for terminology, associative encoding, imagery, peg and phonetic mnemonics, digit-image training, chunking, narrative and spatial scaffolds, retrieval practice, distributed practice, transfer and learning in scientific domains. Public publisher records, bibliographic databases, institutional records, abstracts and accessible article texts informed the working review. Access is specified for individual studies where recorded. Some PDF text extractions were available without page images, and some full texts were inaccessible. The reference register includes background records not extracted in detail.

This is not a systematic review, independent meta-analysis, formal GRADE assessment or complete retraction and correction audit. It has no registered search protocol or independent duplicate screening. The reported numbers are drawn from the selected publications as recorded in the working review, not recalculated from participant data. The selection may omit relevant or contrary evidence. The conclusions are provisional and limited to the defined tasks. On 1 December 2026, a targeted final check matched all 50 register entries to identifiable publication records using DOI or repository identifiers, author and title information. Selected central quantitative findings were checked again against accessible primary text, abstracts or indexed extracts. This was an identity and selective content check, not verification of every author initial, page range, statistical value, full text or publication update. The original catalogue is retained as provenance; discrepancies and remaining limitations are described below.

The assessment considers study design, comparator, consistency, uncertainty, task and population, retention interval, transfer and training cost. Project relevance is separate from evidential strength. A close match between a study and the intended application does not necessarily mean its causal conclusions are strong. A broadly supported learning principle may have only indirect implications for a particular feature.

## Associative learning and mental imagery

### Core evidence

| Study and access | Design and result | Relevance and limitations |
|---|---|---|
| [Paivio (1965)](https://doi.org/10.1016/S0022-5371(65)80064-0), indexed abstract | Paired-associate experiments examined concreteness, imageability and meaningfulness. The work motivates imageable verbal mediators. | Indirect evidence for selecting concrete words; not a comparison of arbitrary symbol lists against ordinary study. Exact sample and effect estimates not extracted. |
| [Bower (1970)](https://doi.org/10.1016/S0022-5371(70)80096-2), indexed abstract | Interacting imagery yielded better associative recall than separate imagery or repetition. | Supports meaningful relational encoding; does not establish that the mere presentation of a concrete word is sufficient. Exact sample and effect estimates not extracted. |
| [Wilton and Mathieson (1996)](https://doi.org/10.1080/713755664), PubMed abstract | Two experiments varied similarity among connections between pairs. Distinct connections improved performance; the apparent interaction advantage was attributable in part to distinctiveness under the authors' interpretation. | A caution against attributing all benefits to interaction alone. Distinctiveness and cue competition deserve attention. |
| [Clark and Paivio (1991)](https://doi.org/10.1007/BF01320076), bibliographic record and abstract | Theoretical review of verbal and nonverbal representation and educational implications. | Provides a framework, not an intervention effect size for Mnemo. |
| [Paivio and Csapo (1973)](https://doi.org/10.1016/0010-0285(73)90032-7), indexed abstract | Experiments examining the relative recall of pictures and words support explanations involving image coding and dual representation. | Actual pictures differ from words that invite imagery. Do not equate picture superiority with the effect of Mnemo's word-only lists. |
| [Wammes, Meade and Fernandes (2016)](https://doi.org/10.1080/17470218.2015.1094494), publisher and institutional abstracts | Seven free-recall experiments compared drawing with writing and other encoding activities. Drawing improved recall. | Adjacent evidence for active elaboration, not a direct test of internally visualised mnemonic words. Drawing is not a current Mnemo exercise. |

### Interpretation for Mnemo

An ordinary mapping such as 42 to Elephant can be learnt as a paired associate. Learning the association and later recovering a number from the word or mental image need not be equally easy. Both directions should eventually be assessed separately. A mnemonic word should be treated as a candidate mediator rather than as evidence of actual imagery.

Distinctive, concrete labels and the avoidance of exact duplicate labels are reasonable engineering choices. Semantic or visual similarity can persist despite exact-string uniqueness, and a learner may not find every suggested word equally memorable. Future training may guide users to establish an identifiable relationship between the target and the mediator rather than passively read a list. A learner with limited imagery may prefer verbal or semantic associations. These are project implications, not proven Mnemo outcomes.

## Classical peg-word mnemonics

[Roediger (1980)](https://doi.org/10.1037/0278-7393.6.5.558), Journal of Experimental Psychology: Human Learning and Memory, 6(5), 558-567. University-hosted article text and institutional abstract inspected.

The experiment involved 150 undergraduates across five conditions: rehearsal, imagery, linking, loci and peg words. Participants learnt 20-word lists. Testing included immediate and next-day recall. Peg and loci instructions were particularly useful for immediate recall when both the item and its correct position were required; linking fell between these conditions and the simpler strategies. The difference between strategies depended on the scoring rule. This is direct evidence for positional mnemonic scaffolding, not a test of Mnemo's ordinary number-word table. The advance preparation of a peg set and the conditions of list learning constrain comparisons with ordinary rehearsal.

Mnemo's mappings can function as pegs when they cue additional target material. When the number itself is the target, digit-image encoding is the more specific description. The same collection may serve either task, but evaluation must distinguish them. The lifetime benefit of a large personal repertoire, its maintenance cost and interference from repeatedly using the same cue with different targets remain open questions.

## Digit-image mnemonics

### Pan et al. (2023): closely aligned training evidence

[Mnemonic-trained brain tuning to a regular odd-even pattern subserves digit memory in children](https://doi.org/10.1038/s41539-023-00177-8). npj Science of Learning, 8, 27. [University-hosted article](https://faculty.ecnu.edu.cn/_upload/article/files/71/98/9a0d27f04166adfe6b9e76bd4f18/47c52315-14cc-4265-ad84-9d655cc925f3.pdf). Methods, behavioural results and discussion inspected in the article text.

41 children were recruited (mean age 12.97); 33 were analysed, including 16 trainees and 17 controls. Assignment reflected interest in training, not random allocation. Trainees learnt 100 mappings for 00-99 and practised their use in a 22-day camp, at least six hours per day. Controls had no contact during that interval. Selected measures were repeated at four months.

On the main short-term digit-pair recognition task, the authors reported a group-by-session interaction, F(1,31) = 15.46, p < .001, and partial eta squared = .30. The reported F statistic and degrees of freedom imply approximately .33 under the usual conversion to partial eta squared; the source reports .30. Without participant data or a clarification from the authors, this discrepancy cannot be resolved here. Do not use the reported effect-size value for power planning. Trainees' mean discrimination index d-prime rose from 1.37 (SE 0.12) to 2.10 (SE 0.19). This index measures discrimination between studied and unstudied probes, not the number of recalled digits or a percentage improvement in general memory. Neural measurements were consistent with pair-based encoding and correlated with performance. Broad cognitive transfer was limited.

The 100-mapping intervention is closely related to Mnemo's numerical concept. However, the training was intensive, included competition practice, used a small non-randomised sample and lacked an active control. The effect cannot be assigned uniquely to learning mappings, nor extrapolated to a brief app session, adults, letter lists or general learning. The paper does not establish the superiority of arbitrary versus phonetic mappings. Exact follow-up effects are reserved for subsequent research rather than assuming that all gains persisted.

### Expert performance and mechanistic evidence

[Hu and Ericsson (2012)](https://doi.org/10.1016/j.cogpsych.2012.01.001) analysed the encodings and narrative strategy used by an exceptional memorist for long digit lists. [Hu et al. (2009)](https://doi.org/10.1037/a0017395) examined the same individual's superior self-paced digit memorisation despite an ordinary rapid digit span. Both abstracts were located. Such work demonstrates a feasible skilled strategy but cannot estimate a novice's expected improvement. The related studies are not independent replications across different learners.

[Yin et al. (2015)](https://doi.org/10.3389/fnhum.2015.00109) provides an fMRI case study of a skilled digit-image user. A [published commentary](https://pmc.ncbi.nlm.nih.gov/articles/PMC4381622/) notes interpretive limitations relating to task design and training; behavioural accuracy in the task was not superior to controls. [Pan et al. (2017)](https://doi.org/10.1016/j.bandc.2017.06.012) examines encoding-related EEG activity in superior mnemonists. These sources were identified for subsequent detailed assessment. Neural differences are not evidence of general cognitive enhancement or app efficacy.

## The Major System and provided code words

The Major System uses sound-based numerical encoding. Its learned sound code and its repertoire of usable words should be distinguished. Two directly relevant series of experiments highlight the importance of preparation and cue generation.

### Patton and Lantzy (1987)

[Testing the limits of the phonetic mnemonic system](https://doi.org/10.1002/acp.2350010405). Applied Cognitive Psychology, 1, 263-271. Publisher abstract inspected; full text not obtained.

| Experiment | Condition | Reported result |
|---|---|---|
| 1 | Phonetic mnemonic training compared with controls | No demonstrated advantage on lists of two-, four- and six-digit numbers. |
| 2 | Stronger training and longer recall allowance | Mnemonic group outperformed controls across the three number lengths. |
| 3 | Learners devised their own keywords rather than receiving them | Mnemonic group performed worse than controls. |

Training and recall time changed together in experiment 2, so the abstract does not isolate their individual effects. Sample sizes, exact means, uncertainty and delay are not extracted. This evidence is an important counterweight to blanket claims of superiority.

### Patton, D'agaro and Gaudette (1991)

[The effect of subject-generated and experimentersupplied code words on the phonetic mnemonic system](https://doi.org/10.1002/acp.2350050207). Applied Cognitive Psychology, 5, 135-148. Publisher abstract inspected; full text not obtained.

Experiment 1 involved 36 undergraduates. Provided keywords supported better number recall than self-generated keywords and the control condition. Experiment 2 tested an additional 12 self-generation participants with a procedure intended to improve completion of the repertoire. The provided-word advantage remained. Experiment 3 involved 28 participants and extended training before comparison; the provided condition again performed better. The studies do not establish a universal advantage of externally supplied words. No exact mean differences, effect sizes or confidence intervals are available in the abstract.

### Implications for catalogue design

The findings directly motivate offering ready-made phonetic code words while allowing personal editing. Mnemo's current German-oriented catalogue with English fallback is an implementation of this design option, not a replication of the experiments. Dedicated catalogues for each supported language combination are planned. Their sound accuracy, familiarity, distinctiveness, cultural suitability, learning time and subsequent retrieval should be evaluated separately. A 1,000-position catalogue is not equivalent to a learnt 1,000-position repertoire. The studies do not establish the optimal catalogue size, vocabulary, language combination or two-word reserve strategy.

## Self-generation and personalisation

[Bertsch, Pesta, Wiscott and McDaniel (2007)](https://doi.org/10.3758/BF03193441). The generation effect: a meta-analytic review. Memory & Cognition, 35, 201-210. PubMed abstract inspected. Across 86 studies and 445 effect estimates, the reported average standardised advantage of generating rather than reading information was 0.40, with substantial variation across moderators. This is a broad memory phenomenon, not a pooled effect for generating Major words.

A supplied phonetic repertoire may reduce the effort of finding valid code words; generating one's own target response may instead foster elaboration in other tasks. These findings need not be contradictory: the learner's task and the measured outcome differ. Mnemo should preserve both provided candidates and self-selection. AI generation, choosing a suggested word, inventing a word and actively retrieving an association are distinct activities. None can be assumed superior for all learners.

## Transfer to non-numerical learning lists

[Roberts et al. (2025)](https://doi.org/10.1038/s41598-025-87612-5). Symbolism itself does not improve memory for elements on the periodic table. Scientific Reports, 15, 4278. Indexed publisher results inspected; full article access was blocked in the direct publisher request. Knowledge of the meaning of chemical symbols improved memory relative to meaningless letters, but symbolic notation did not in itself outperform corresponding element names. This is not a comparison of mnemonic word mediation with ordinary chemistry instruction, so it neither validates nor refutes Mnemo's chemistry list.

A symbol-word mapping for a letter, mathematical operator, element or programming command may help recall an arbitrary label, transcription or definition. These are different endpoints from correct pronunciation, calculation, chemical reasoning or writing functioning code. The reviewed literature did not identify a controlled evaluation directly matching Mnemo's particular reusable mapping approach across those domains. This absence in a targeted search is not proof that no related research exists. Any educational claim must specify the task and separate retention of facts from conceptual understanding and transfer.

## Chunking and numerical recoding

Chunking is the organisation of several elements into a functional unit. Segmentation is an observable operation, whereas successful chunking is a cognitive process. The two must not be equated. For example, 074208321459 can be segmented into six two-digit groups (07, 42, 08, 32, 14, 59) or four three-digit groups (074, 208, 321, 459). A familiar mnemonic association may help a learner treat each group as a single unit. Leading zeroes must be preserved in the task and recovered when decoding. This illustration does not show that the learner actually has six or four chunks in memory. A three-digit repertoire also introduces a larger acquisition cost, and a two-word reserve entry is not necessarily processed as a single chunk.

| Source | Contribution | Limitation and relevance |
|---|---|---|
| [Miller (1956)](https://doi.org/10.1037/h0043158), Psychological Review, 63, 81-97 | Historical analysis of capacity and recoding. | The familiar seven plus or minus two is not a universal capacity limit or an app design rule. Publisher record consulted. |
| [Gobet et al. (2001)](https://doi.org/10.1016/S1364-6613(00)01662-4), Trends in Cognitive Sciences | Review of chunking mechanisms in learning, language and expertise. | Conceptual foundation; not a controlled evaluation of digit-image catalogues. Indexed abstract consulted. |
| [Cowan (2001)](https://doi.org/10.1017/S0140525X01003922), Behavioral and Brain Sciences, 24 | Analysis of capacity limits under conditions designed to constrain rehearsal and recoding. | The approximate four-chunk estimate depends on measurement conditions. Not a fixed maximum for a story or memory palace. Publisher and indexed records consulted. |
| [Mathy and Feldman (2012)](https://doi.org/10.1016/j.cognition.2011.11.003), Cognition, 122, 346-362 | Experiments manipulating the compressibility of stimulus sequences through patterns. | Supports the importance of informational structure; does not establish an optimum mnemonic catalogue size. Indexed abstract and publisher excerpts consulted; direct full article request blocked. |
| [Ericsson, Chase and Faloon (1980)](https://doi.org/10.1126/science.7375930), Science, 208, 1181-1182 | One trained participant increased digit span from 7 to 79 after more than 230 hours of laboratory practice. Familiar running times were among the recoding resources. | Single-case skill acquisition; not a typical treatment effect, evidence of expanded general working-memory capacity, or proof of transfer. Publisher abstract and related review consulted. |

Implication for Mnemo: measure acquisition time, mapping accuracy, recoding latency and ordered retrieval separately. Evaluate two- and three-digit systems only after specifying mastery criteria and controlling total practice time. There is no established reason to assume that 1,000 entries will yield greater net educational benefit than 100 entries for every learner.

## Narrative and associative linking

A link method connects successive representations; a story method organises representations within a broader meaningful sequence. They overlap. For example, an elephant launches a rocket which lands on a piano (local links); a story about an elephant travelling to the moon in a rocket controlled by a piano gives a broader narrative context. These are illustrative instructions, not tested materials. In a chain, failure to retrieve a link may disrupt later recall. A narrative could offer additional contextual cues, but can also introduce irrelevant details, order errors or interference.

### Bower and Clark (1969)

[Bower, G. H., and Clark, M. C. (1969). Narrative stories as mediators for serial learning. Psychonomic Science, 14, 181-182.](https://doi.org/10.3758/BF03332778) Extracted article text consulted from a publicly indexed copy; visual PDF screenshot requests did not succeed. Twenty-four undergraduates (12 per condition) learnt 12 lists of 10 concrete nouns. Participants were assigned alternately to narrative or control conditions, with study time matched within pairs. Immediate recall was near ceiling (reported medians 99.9% and 99.1%). The later test took place after all lists in the same session and supplied the first word of each list as a cue. The reported average of list median scores for correct positions was 93% in the narrative condition and 13% in controls. These are not group means or long-term retention percentages. The design suggests narrative organisation can support recall after competing lists. Small sample, historical laboratory setting, alternate assignment and cued within-session testing limit inference. No test of arbitrary digit mappings or educational transfer.

### Borges, Arnold and McClure (1976)

[Effect of mnemonic encoding techniques on immediate and delayed serial learning. Psychological Reports, 38, 915-921.](https://doi.org/10.2466/pr0.1976.38.3.915) Publisher abstract consulted. Sixty undergraduates studied four ten-item lists using story, pegword or self-selected control strategies. Immediate recall did not significantly differ. Reported relative decreases by the final recall test after all four lists were 12%, 52% and 28%, respectively. These are losses relative to initial performance, not absolute recall percentages. This supports a narrative benefit in the specific multi-list task; it does not establish general superiority over pegwords. Exact delay duration, uncertainty estimates and allocation details were not extracted from the restricted full article.

For the comparison of linking, peg and loci instructions in Roediger (1980), see [Classical peg-word mnemonics](#classical-peg-word-mnemonics). The scoring of exact order is particularly relevant to sequence reconstruction.

## Method of loci: quantitative evidence

The classical procedure uses distinct, retrievable places as cues for items, often following a learnt route. It is an organisational strategy, not merely imagining a visually attractive scene. Learners need a reliable relationship between anchors and targets, particularly when exact sequence matters.

| Review | Main quantitative finding | Methodological boundary |
|---|---|---|
| [Twomey and Kroneisen (2021). The effectiveness of the loci method as a mnemonic device: Meta-analysis. Quarterly Journal of Experimental Psychology, 74.](https://doi.org/10.1177/1747021821993457) | 13 randomised controlled trials, mostly university settings; Hedges' g = 0.65, 95% confidence interval 0.45 to 0.85; I² = 45.5%. | Reporting of random sequence generation and allocation concealment was often inadequate. Publisher abstract reviewed. |
| [Ondřej, J. (2025). The method of loci in the context of psychological research: A systematic review and meta-analysis. British Journal of Psychology, 116, 930-986.](https://doi.org/10.1111/bjop.12799) | Combined adult analysis, n = 3,006, immediate serial recall versus rehearsal: d = 0.88, reported 95% interval 0.47 to 1.25, Bayesian model-averaged analysis. | Substantial heterogeneity, publication bias and small-study effects. Overall GRADE assessments were low to very low, with general effectiveness particularly uncertain. Indexed full article and publisher sections consulted. |

The reviews are not independent replications of the same experiment. Their underlying literature may overlap, and estimands, populations and analytical methods differ. Neither estimate should be converted into a percentage increase in memory or used as an effect-size prediction for Dreamscapes. The 2025 review's large estimate is compatible with substantial uncertainty concerning its magnitude; the review also reports divergent sensitivity estimates. No independent pooled estimate is calculated here.

## Flexible spatial and non-spatial scaffolds

### Legge et al. (2012)

[Legge, E. L. G., Madan, C. R., Ng, E. T., and Caplan, J. B. (2012). Building a memory palace in minutes: Equivalent memory performance using virtual versus conventional environments with the Method of Loci. Acta Psychologica, 141, 380-390.](https://doi.org/10.1016/j.actpsy.2012.09.002) Indexed primary abstract and article-text excerpts inspected; direct publisher and institutional PDF requests were blocked or timed out. Participants studied a virtual environment for at most five minutes before applying the technique to ten lists of eleven unrelated words. No statistically significant difference between the two loci protocols was reported. Importantly, the strict items-in-position analysis across all assigned participants did not find a significant group effect; both loci conditions outperformed controls on strict scoring in the analysis restricted to strategy-compliant participants. Lenient scoring showed a weaker group effect in the all-inclusive analysis. See sections 3.2 and 3.3 and [Ondřej (2025), study-level synthesis](https://doi.org/10.1111/bjop.12799). The compliant-only comparison can be affected by selection and the absence of a significant difference is not a formal demonstration of equivalence. This is a particularly direct precedent for using newly learnt rather than long-familiar locations. It does not show that completely self-imagined, unstructured scenes yield equivalent recall, nor that VR is necessary for Mnemo.

### Caplan et al. (2019)

[Caplan, J. B., Legge, E. L. G., Cheng, B., and Madan, C. R. (2019). Effectiveness of the method of loci is only minimally related to factors that should influence imagined navigation. Quarterly Journal of Experimental Psychology, 72, 2541-2553.](https://doi.org/10.1177/1747021819858041) Publisher abstract reviewed. Participants used three different virtual environments (apartment, open field and radial-arm maze) to memorise five eleven-word lists. Environment-related performance differences were statistically significant but small; navigation-relevant knowledge and ability were not major predictors of verbal recall. The authors propose considering loci as a type of imagery-based peg strategy. This is a promising rationale for investigating more flexible anchors, not proof that stable locations, order or spatial structure can be discarded. Full statistical extraction remains pending. The [study data](https://osf.io/yvtp2/) are linked by the publisher, not reanalysed here.

### Kluger et al. (2022)

[Kluger, F. E., Oladimeji, D. M., Tan, Y., Brown, N. R., and Caplan, J. B. (2022). Mnemonic scaffolds vary in effectiveness for serial recall. Memory, 30, 869-894.](https://doi.org/10.1080/09658211.2022.2052322) PubMed abstract and publisher terminology consulted. Participants generated scaffolds based on familiar routes, body parts, autobiographical stories and routine activities. Route, body and story scaffolds improved serial recall relative to a no-scaffold control. Body and route conditions performed similarly and surpassed the other scaffolds in the reported comparison. The story scaffold was an existing autobiographical narrative, not an improvised story linking the new words. Imagery aptitude and vividness measures did not predict accuracy in that study. A second experiment did not support the proposed embodiment explanation for the body scaffold's effectiveness. No quantitative sample or effect-size extraction completed here. For Dreamscapes, this is a reason to consider multiple structured cue types while preserving distinct, retrievable anchors; not evidence that every imagined environment is equally effective.

## Training, durability and neural correlates

[Dresler et al. (2017). Mnemonic training reshapes brain networks to support superior memory. Neuron, 93, 1227-1235.e6.](https://doi.org/10.1016/j.neuron.2017.02.003) Indexed primary full-text excerpts and abstract consulted. Six weeks of loci training in novices was associated with changes in functional connectivity related to memory improvement; the association extended to follow-up performance up to four months after training. The study also compared memory athletes with controls. Neural correlates are not in themselves evidence of improved general cognition or educational performance.

[Wagner et al. (2021). Durable memories and efficient neural coding through mnemonic training using the method of loci. Science Advances, 7, eabc7606.](https://doi.org/10.1126/sciadv.abc7606) Indexed primary full-text excerpts and abstract consulted. The training analysis included 50 novices: 17 mnemonic training, 16 active working-memory controls, 17 passive controls. The loci programme comprised 40 half-hour sessions across six weeks. The number of words retained at both 20 minutes and 24 hours increased relative to the controls. At a four-month retest, 45 participants remained; improvement in free recall relative to pre-training was 22.67 words (SEM 4.87) for mnemonic training, -0.71 (SEM 2.65) for active control and -1.50 (SEM 2.79) for passive control. These are changes in recall performance at retest, not the number of originally studied words retained for four months. The original task material was reused at retest, limiting inference about novel lists. The training participants are a subsample of the earlier Dresler study, so these findings must not be counted as an independent replication. This provides evidence for durability of trained performance on word-list tasks, not Mnemo-specific efficacy.

## Retrieval practice: primary experiments

### Roediger and Karpicke (2006)

[Roediger, H. L., III, and Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science, 17, 249-255.](https://doi.org/10.1111/j.1467-9280.2006.01693.x) Publisher abstract and [public article-text copy](https://studylib.net/doc/28074646/1.-roediger-and-karpicke--2006---2-) consulted. In two experiments, university students studied prose and were assigned to different restudy and recall conditions. Experiment 1 assessed delays of five minutes, two days and one week. Experiment 2 compared four study periods (SSSS), three study periods and one test (SSST), and one study period and three tests (STTT). The tests during learning did not provide feedback.

| Experiment 2 condition | Five-minute final recall | One-week final recall |
|---|---:|---:|
| SSSS | 83% | 40% |
| SSST | 78% | 56% |
| STTT | 71% | 61% |

Values are proportions of passage idea units recalled, reported in the article text and Figure 2, not percentages of participants. The reversal illustrates the distinction between immediate performance and retention. The learners' confidence after rereading was not a reliable indicator of later recall. These are condition means at separate test delays, not individual forgetting curves. The finding concerns prose and specific laboratory conditions; it does not determine the size of the benefit for a Major catalogue, nor demonstrate that feedback is unnecessary in general.

### Karpicke and Roediger (2008)

[Karpicke, J. D., and Roediger, H. L., III (2008). The critical importance of retrieval for learning. Science, 319, 966-968.](https://doi.org/10.1126/science.1152408) [Author-hosted primary article](https://learninglab.psych.purdue.edu/downloads/2008/2008_Karpicke_Roediger_Science.pdf), including Figure 2 on printed page 967, and PubMed abstract consulted. College students learnt 40 Swahili-English pairs. After the first correct recall, each condition differed in whether that pair continued to appear in study and test trials. Cumulative initial acquisition approached ceiling across the conditions, but one-week retention differed considerably.

| Treatment of a correctly recalled pair | Approximate one-week recall |
|---|---:|
| Continue studying and testing | 80% |
| Continue testing, discontinue restudy | 80% |
| Continue restudy, discontinue testing | 36% |
| Discontinue both | 33% |

These rounded values follow the authors' reported summary. Practice trial counts differed across conditions; this was a specific vocabulary experiment, not a universal effect estimate. It is particularly relevant to the acquisition of arbitrary cue-target associations. A Mnemo item should not be permanently retired after one correct response. Conversely, these results do not imply that initial encoding or corrective restudy can be omitted for an unfamiliar association.

## Distributed practice and the timing of review

[Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., and Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. Psychological Bulletin, 132, 354-380.](https://doi.org/10.1037/0033-2909.132.3.354) Indexed and institutional abstracts consulted. The review included 839 assessments across 317 experiments in 184 articles. The relationship between study spacing and subsequent retention was conditional on the delay before the final test. These counts refer to assessments and experiments, not independent learners. A pooled effect for Mnemo is not derivable from them.

[Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., and Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. Psychological Science, 19, 1095-1102.](https://doi.org/10.1111/j.1467-9280.2008.02209.x) Publisher-indexed PubMed and institutional abstracts consulted. More than 1,350 participants learnt facts, reviewed them after gaps extending to 3.5 months, and took a final test after a further delay of up to one year. Longer desired retention generally favoured longer study gaps, but excessive gaps reduced performance. The optimum gap was roughly 20-40% of a one-week post-review delay and 5-10% of a one-year delay in these experiments. These ratios relate to the experimental two-study-event arrangement. They are not a validated multi-review scheduling rule or individual forgetting curve.

Implication for Mnemo: distinguish initial acquisition from maintenance, and the interval between practice events from the retention interval after practice. Do not equate greater spacing with greater learning in all circumstances. Avoid asserting that one sequence of days is scientifically optimal for every item, learner or goal.

## Combining the principles: spaced retrieval and successive relearning

[Latimier, A., Peyre, H., and Ramus, F. (2021). A meta-analytic review of the benefit of spacing out retrieval practice episodes on retention. Educational Psychology Review, 33, 959-987.](https://doi.org/10.1007/s10648-020-09572-8) Publisher abstract and change history consulted. Across 29 studies, the authors analysed 39 effects comparing distributed with massed retrieval (g = 0.74) and 54 effects comparing expanding with uniform schedules (g = 0.034, not significant). Number of retrieval exposures moderated the latter comparison. The non-significant result is not proof of equivalence or evidence against adaptive scheduling. It does mean that a fixed expansion of intervals cannot be justified as universally superior. The publisher records a 2021 correction to a typographical error in the abstract. Full statistical tables were not extracted.

[Karpicke, J. D., and Bauernschmidt, A. (2011). Spaced retrieval: Absolute spacing enhances learning regardless of relative spacing. Journal of Experimental Psychology: Learning, Memory, and Cognition.](https://pubmed.ncbi.nlm.nih.gov/21574747/) Indexed abstract consulted. The experiments found benefits from increasing total spacing of retrieval opportunities but no general advantage of one relative schedule (expanding, equal or contracting). The task-specific result supports meaningful gaps rather than a universal expansion rule.

[Rawson, K. A., and Dunlosky, J. (2011). Optimizing schedules of retrieval practice for durable and efficient learning: How much is enough? Journal of Experimental Psychology: General, 140, 283-302.](https://doi.org/10.1037/a0023956) Indexed abstract consulted. Participants practised concepts to different correct-recall criteria and returned for subsequent relearning sessions. Retention and reacquisition were assessed after one to four months, with efficiency measured in practice trials. The authors recommended an initial criterion of three successful recalls and three spaced relearning sessions for the studied materials. This is a candidate protocol for comparison, not an established requirement for Mnemo or a substitute for adaptation and validation.

A training workflow may therefore consist of initial study, unaided recall, corrective feedback, another retrieval opportunity and later review. Initial learning and long-term maintenance should not use identical mastery criteria by assumption. Neither the scheduler, number of recalls nor interval lengths are decided for Mnemo.

## Evidence syntheses and educational relevance

[Dunlosky et al. (2013). Improving students' learning with effective learning techniques: Promising directions from cognitive and educational psychology. Psychological Science in the Public Interest, 14, 4-58.](https://doi.org/10.1177/1529100612453266) Publisher abstract and accessible text consulted. The review evaluated ten techniques and assigned high utility to practice testing and distributed practice, based on applicability across learners, tasks and contexts. Utility is broader than an effect size and must not be presented as a formal grade for every implementation.

[Donoghue, G. M., and Hattie, J. A. C. (2021). A meta-analysis of ten learning techniques. Frontiers in Education, 6, 581216.](https://doi.org/10.3389/feduc.2021.581216) Full-text HTML, Table 1 and discussion consulted. The synthesis reported 242 studies and 1,619 effects. Its estimates for distributed practice and practice testing were d = 0.85 and d = 0.74 respectively. Both categories had substantial heterogeneity (I-squared 83% and 86%). Much of the overall evidence concerned factual outcomes, short delays and limited transfer. Category estimates were not head-to-head tests with identical materials or controls and should not be summed or interpreted as a ranking of Mnemo features.

[Ruitenburg et al. (2026). A meta-analysis of the effectiveness and boundary conditions of retrieval practice, distributed practice, and interleaved practice in authentic school classrooms. Educational Psychology Review, 38, 137.](https://doi.org/10.1007/s10648-026-10225-5) Published 29 October 2026. Full-text HTML, results sections and discussion consulted. Across the three techniques, 53 studies contributed 233 effect sizes and 7,303 participants. The classroom-specific estimates were:

| Strategy | Studies | Participants | Hedges' g | 95% confidence interval |
|---|---:|---:|---:|---|
| Retrieval practice | 31 | 3,391 | 0.37 | 0.18 to 0.56 |
| Distributed practice | 15 | 2,010 | 0.20 | 0.03 to 0.36 |

The analysis also included interleaving. The overall effects were positive, with considerable variation, and smaller than many laboratory or mixed-setting estimates. Retrieval benefits were significant for factual knowledge and retention, but not for conceptual or procedural knowledge, comprehension or transfer in the relevant moderator analyses. These non-significant subgroups do not establish an absence of benefit. Distributed practice differed positively from massed practice but not significantly from less-distributed practice. Neither estimate directly tests mnemonic repertoires or Mnemo. Study sets may overlap earlier reviews, and numbers of participants should not be summed across reviews.

## Feedback, comparator choice and transfer

[Gonçalves, A. de O., Muniz, B. F. B., and Jaeger, A. (2025). Retrieval practice versus elaborative encoding: A systematic and meta-analytic review. Educational Psychology Review, 37, 100.](https://doi.org/10.1007/s10648-025-10076-6) Publisher abstract consulted. Forty-four studies yielded 142 comparisons. Retrieval showed a small overall advantage over elaborative tasks (g = 0.14), with a larger advantage in the feedback subgroup (g = 0.50); without feedback the elaborative conditions were favoured. The aggregate benefit was concentrated in comparisons with concept mapping and group discussions, rather than all elaboration methods. This is particularly relevant to a system combining imagery, association and recall. It does not show that retrieval invariably supersedes mnemonic encoding, or that feedback timing alone causes the observed subgroup differences.

[Pan, S. C., and Rickard, T. C. (2018). Transfer of test-enhanced learning: Meta-analytic review and synthesis. Psychological Bulletin, 144, 710-756.](https://doi.org/10.1037/bul0000151) Indexed abstract consulted. Across 122 experiments in 67 published and unpublished articles, the analysis of 192 transfer effects (N = 10,382) reported d = 0.40, 95% CI 0.31 to 0.50, against non-testing re-exposure. Transfer depended on task characteristics. A general transfer benefit does not establish far transfer to unrelated domains or improvement in general intelligence.

For Mnemo, learning a mnemonic word for a programming command, remembering the command's meaning and using it appropriately are separate outcomes. Testing the mapping alone cannot establish domain understanding. Likewise, learning 42 to elephant does not establish retrieval in the reverse direction, exact serial recall or successful use under time pressure. Each relevant outcome needs its own assessment.

## Mnemonics in scientific learning

A targeted supplementary search identified the following directly relevant educational precedents. These findings refine the evidence gap for non-numerical learning lists: research on mnemonics in science exists, while a sufficiently matched evaluation of the intended reusable cross-category repertoire has not been identified.

| Reference | Finding and boundary |
|---|---|
| [Brahler and Walker (2008)](https://doi.org/10.1152/advan.00083.2007), Advances in Physiology Education, 32, 219-224 | A programme combining imagery and keyword elaboration supported learning meanings of Greek and Latin scientific word parts relative to rote learning in a vocational secondary-school context. This was not an evaluation of fixed arbitrary numerical and letter mappings. |
| [Tullis and Qiu (2022)](https://doi.org/10.1037/xap0000350), Journal of Experimental Psychology: Applied, 28, 71-84 (online 2021) | Five experiments compared mnemonics constructed by learners and by others for chemistry material; self-generation supported recall of content and cues. This is not a comparison of supplied versus self-constructed reusable phonetic catalogues. |
| [Tullis and Zhang (2026)](https://doi.org/10.1037/xap0000544), Journal of Experimental Psychology: Applied, 32, 38-56 (online 2025) | Two experiments with 69 college students each compared retrieval practice, mnemonic generation and restudy on chemistry concepts. Both active strategies improved memory and transfer relative to restudy; test performance did not differ detectably between the active strategies. Retrieval practice took approximately half the time of mnemonic generation. The tests followed delays of five minutes or two days. The result is not proof of equivalence or of the performance of a previously learnt repertoire. |
| [Roberts, Tran and Fernandes (2025)](https://doi.org/10.1038/s41598-025-87612-5), Scientific Reports, 15 | Knowing the meaning of chemical symbols supported their recall relative to unfamiliar symbols, but did not make symbol-format items more memorable than corresponding names. The research does not test Mnemo's mnemonic mediation. |

The new chemistry comparison is particularly useful because it motivates comparing against an effective active strategy rather than a weak passive baseline. It also suggests that measuring total learning time, not just correct responses, is essential. Whether reuse reduces mnemonic construction time on subsequent tasks is a distinct empirical question. The self-generation result in chemistry and the supplied-word advantage in some phonetic studies concern different interventions and should not be treated as conflicting general laws.

## Comparative evidence assessment

The following editorial categories are used for the claims considered here. They are not validated evidence scores, formal GRADE ratings, or a systematic risk-of-bias assessment:

| Category | Working definition |
|---|---|
| A | Broad empirical support for a practice principle across multiple studies and syntheses; effects remain conditional on task and implementation. |
| B | Established cognitive principle or experimentally supported, task-specific finding; not necessarily a standalone educational intervention. |
| C | Specific empirical support with restricted scope, substantial uncertainty, limited replication or important boundary conditions. |
| D | Sufficiently direct evidence not identified in this review, or the particular implementation has not been evaluated. |

D does not mean evidence of ineffectiveness. C does not mean a small effect. No category is an estimate of the size of Mnemo's benefit. Relevance judgements refer to the current project concept, not to the quality of the cited study.

| Approach | Assessment | Mnemo relevance | Supported claim and principal limitation |
|---|---|---|---|
| Retrieval practice | A | Very high | Recall practice supports retention across many tasks; benefit depends on comparator, feedback and outcome. |
| Distributed practice | A | Very high | Spacing learning opportunities supports retention; optimal gaps depend on target delay and material. |
| Spaced retrieval | A | Very high | Spacing retrieval opportunities is supported by a targeted synthesis and the converging literature on both principles; no universal scheduler is established. |
| Associative learning | B | Very high | Associations can support cue-dependent recall; a broad process, not a single intervention with a common effect size. |
| Paired-associate learning with encoding aids | B | Very high | Experiments support particular mediators in paired recall; arbitrary symbols and domain understanding are not equivalent to noun pairs. |
| Mental imagery | B | Very high | Interactive images can support relational recall; word imageability alone does not establish that imagery occurs. |
| Dual coding | B | High | A theoretical framework with empirical support for verbal and non-verbal representations; no direct test of the app. |
| Chunking | B | Very high | Familiar organisation and recoding can support memory performance; segmentation alone is insufficient. |
| Generation effect | B | High | Generating material rather than reading it can improve recall; does not establish that constructing a complete mnemonic catalogue is preferable. |
| Peg system | C | Very high | Direct experimental evidence for ordered recall with learned anchors; initial acquisition and wider reuse are separate questions. |
| Major system | C | Very high | Direct evidence under specific training and code-word provision conditions; no general advantage for all users or all catalogues. |
| Digit-image mnemonics | C | Very high | Closely aligned training and expert studies support digit-task performance; limited causal certainty, high effort and limited generalisation. |
| Story method | C | Very high | Narrative organisation supports ordered recall in selected experiments; limited contemporary replication and long-term evidence in the reviewed set. |
| Linking method | C | High | Associative chains can aid serial recall; retrieval failures may disrupt order and subsequent recall. |
| Method of loci | C | Very high | Positive pooled estimates for recall; published risk-of-bias concerns constrain confidence in magnitude and generalisation. |
| Alternative mnemonic scaffolds | C | Very high | Particular body, narrative and spatial scaffolds have been tested; freely constructed Dreamscapes remain untested. |
| Mnemo's non-numerical symbol-to-word mappings | D | Very high | Related evidence exists, but an adequately matched intervention for the intended letter, science and IT applications has not been identified. |
| Integrated Mnemo system | D | Central | Research-informed design; no project-specific empirical effectiveness evaluation has been completed. |

These categories describe the reviewed claims rather than a universal ranking of learning techniques. Some are processes or frameworks rather than interventions. The evidence base for each is not independent: studies and reviews can overlap, and a single intervention can combine several mechanisms.

## Reconciling findings without overstating them

### Provision and personalisation

The general generation effect does not contradict the advantage of supplied code words in some phonetic-mnemonic experiments. Generating a target under a constrained prompt and constructing an entire suitable mnemonic system are different tasks. The latter imposes search, phonetic verification and consistency costs. An editable default catalogue offers a plausible compromise between availability and personal choice; its educational advantage is a hypothesis.

### Retrieval and elaboration

Gonçalves et al. (2025) report that retrieval's advantage over elaborative encoding is smaller than against simpler comparison conditions and varies with feedback. This supports evaluating both strategies rather than assuming that retrieval always replaces elaboration. Combining mnemonic encoding and spaced retrieval is reasonable, but an additive or synergistic effect requires a direct component comparison.

### Loci and flexible scaffolds

A large pooled effect for immediate ordered recall can coexist with low certainty about the effect magnitude. The comparison against rehearsal is not a demonstration of superiority over every alternative. Virtual and non-spatial scaffold studies motivate Dreamscapes, not removal of all stable cues or proof of equivalence to classical loci.

## Limitations and safeguards for future claims

| Limitation | Implication for Mnemo |
|---|---|
| Selection and publication bias | Positive results may be overrepresented; report null and adverse findings. |
| Small or selected samples | Do not generalise expert or single-case gains to typical beginners. |
| Unequal practice time and comparator quality | Include acquisition and maintenance time; compare credible active alternatives. |
| Different outcome definitions | Distinguish item, order, mapping, reconstruction, comprehension and application outcomes. |
| Immediate versus delayed testing | Assess durable unaided recall separately from initial success. |
| Limited transfer | Do not infer general memory capacity, intelligence or domain competence. |
| Reuse and interference | Test confusion between mappings, categories and multiple episodes using the same cue. |
| Linguistic and individual variation | Do not assume catalogue suitability, imagery vividness or phonetic accuracy across languages and learners. |
| Overlapping evidence | Avoid counting related publications or overlapping meta-analyses as independent replications. |
| Mechanistic neuroimaging | Neural correlates are not sufficient evidence of educational benefit or causality. |
| Software versus learning intervention | Regression tests verify code behaviour, not learning efficacy. |

A fair comparison must include the initial time spent learning the repertoire. A possible long-term efficiency gain from reuse must be evaluated against the alternative of practising learning material directly. Greater numerical compression does not necessarily yield a better net outcome when catalogue acquisition, retrieval latency, errors and maintenance are included. Accessibility and learner preference may also affect adoption.

## Claims policy for README, applications and presentations

| Defensible wording at present | Wording to avoid |
|---|---|
| Mnemo is a personalised, research-informed mnemonic learning system. | Mnemo is a scientifically proven learning system. |
| Its design draws on research into associative encoding, mental imagery and mnemonic techniques. | Every association in Mnemo has been scientifically validated. |
| Prepared, editable phonetic catalogues are motivated by research on code-word provision. | Mnemo's 1,000-entry catalogue is proven superior to self-generated alternatives. |
| Planned Training will draw on retrieval and distributed practice. | Mnemo already delivers the proven effects of spaced repetition. |
| Dreamscapes is a planned loci-inspired narrative and spatial learning environment. | Dreamscapes is proven equivalent or superior to memory palaces. |
| The integrated approach requires empirical evaluation. | Mnemo improves memory by a specified percentage or makes learning universally faster. |

Suggested public summary:

> Mnemo is a personalised, research-informed mnemonic learning system. Its implemented Symbol Lists mode supports the creation and management of reusable mnemonic associations. Planned Training and Dreamscapes modes will explore their combination with retrieval practice, distributed practice and narrative and spatial mnemonic techniques. Research supports several constituent approaches for defined memory tasks, but the effectiveness, efficiency and transfer of their particular integration within Mnemo remain to be empirically evaluated.

## Implications for planned Training and Dreamscapes

The following are design candidates derived from the reviewed literature, not existing features or decisions about a final algorithm.

| Candidate feature | Rationale | Verification needed |
|---|---|---|
| Cue-to-word and word-to-cue practice | Separate retrieval directions | Accuracy and latency in each direction |
| Answer attempt before reveal | Distinguish retrieval from exposure | Unaided versus assisted responses |
| Corrective feedback | Support recovery of missing or incorrect associations | Error recurrence and delayed retention |
| Repeated successful recalls | One success is insufficient evidence of durability | Delayed unaided recall |
| Review across sessions | Combine retrieval and spacing | Retention, time cost and adherence |
| Item-level progress | Different mappings may need different practice | Calibration of future recall predictions |
| Application tasks | Test use of a repertoire rather than possession | Novel sequences, exact order and domain tasks |
| Mapping revision awareness | Edited associations may invalidate prior progress | Defined reset or version-aware migration policy |

Progress should distinguish exposure, successful independent recall and delayed performance. Candidate research measures include attempted and successful recalls, cue direction, elapsed time, assistance, interval since prior practice, version of the mapping, session completion, and time to criterion. A study should distinguish practice data from outcome tests, use equivalent independent assessment opportunities and account for total acquisition and practice time. Compare active control conditions as well as passive restudy where feasible. Collect only data necessary for the defined study with appropriate approvals and consent. No participant instrumentation is implemented here.

### Flexible mnemonic environments

A Dreamscape may be a learner-designed imagined scene, a network of distinct locations, a route, or a narrative connecting established mnemonic representations. It is not necessarily a 3D or VR software environment. To qualify as loci-inspired rather than solely narrative, it should use spatial locations as reliable retrieval cues. An unstructured scene can still support imagery, but its spatial organisation and ordered recall performance must be evaluated separately. A fixed route can be useful without being mandatory for every Dreamscape use case. If exact order is required, an alternative explicit ordering or retrieval structure is a candidate design requirement.

| Candidate design choice | Supporting precedent | Evidence still needed |
|---|---|---|
| Recently learnt or learner-designed places | Legge et al. (2012) | Self-imagined versus externally presented places |
| Flexible spatial structure | Caplan et al. (2019) | Fixed route versus a flexible scene with controlled anchors |
| Non-spatial or autobiographical scaffolds | Kluger et al. (2022) | Relative effectiveness for Mnemo tasks |
| Narrative connections | Bower and Clark (1969); Borges et al. (1976) | Retention after days and weeks, exact sequence and interference |
| Practice of reusable digit mappings | Ericsson et al. (1980); digit-image evidence discussed above | Net benefit including catalogue acquisition cost |
| Training for durable recall | Dresler et al. (2017); Wagner et al. (2021) | Shorter training, new learning material and educational transfer |

The application should not claim a visualisation occurred merely because a word or location was displayed. It should not claim an arbitrary scene constitutes a chunk, or that more elaborate scenes necessarily improve learning. Possible risks include excessive construction time, confusion between similar scenes, repeated-anchor interference and incomplete sequence recovery. These are testable design considerations, not established adverse effects of Mnemo.

## Research objective and candidate questions

The overarching question is whether an acquired, reusable mnemonic repertoire supports the learning, retention and retrieval of new material sufficiently to justify the time and effort needed to acquire and maintain it. Accuracy, efficiency, durability and transfer are distinct outcomes. No benefit or break-even point is assumed. The proposed comparisons are research candidates rather than a registered protocol, and the gaps refer to the reviewed literature and Mnemo's particular implementation rather than proven absences of research worldwide.

| ID | Gap | Candidate question | Priority and dependency |
|---|---|---|---|
| RQ1 | Incremental value of reusable associations in scientific learning | Does learning with a previously acquired repertoire improve delayed recall of a defined scientific list relative to direct learning with comparable practice? | First pilot candidate; F to I |
| RQ2 | Acquisition cost and repeated application | Does any later efficiency advantage compensate for acquisition and maintenance time across successive learning tasks? | Measure time in pilot; longitudinal study for the full question |
| RQ3 | Provision and personalisation | How do supplied, editable and self-constructed mappings differ in acquisition, durability, effort and usability? | Separate component study after feasibility |
| RQ4 | Numerical coding structure | Does phonetic structure add value relative to arbitrary number-word mappings when visualisation and training are comparable? | Separate numerical study; catalogue and language control |
| RQ5 | Integration with retrieval and spacing | Does a mnemonic repertoire add benefit to an otherwise equivalent retrieval-practice intervention? | Core comparison for RQ1; scheduler comparisons later |
| RQ6 | Interference and reuse | Does reusing associations across different episodes or domains produce confusion, and do contextual cues mitigate it? | Repeated-task study; record intrusions in pilot |
| RQ7 | Transfer and application | Does learning through a repertoire support novel but structurally related tasks beyond memory for practised items? | Exploratory near-transfer measures; separate far-transfer study |
| RQ8 | Flexible narrative and spatial scaffolds | How do Dreamscapes compare with conventional loci or narrative linking for ordered recall, time and user experience? | After Phase J; not first pilot |

Priorities reflect conceptual relevance and practical feasibility, not measured effect sizes. RQ1 and RQ5 may be addressed by the same contrast. The remaining questions should not all be converted into experimental arms in the initial pilot.

## Recommended first research direction: one bounded scientific learning list

Candidate question for a later effectiveness study: Among learners with an appropriate baseline level of knowledge, does using an acquired, reusable mnemonic repertoire alongside retrieval practice improve delayed, unaided recall of a specified scientific learning list compared with direct retrieval practice, under explicitly comparable learning conditions and with acquisition and maintenance time recorded?

The first pilot should establish whether such a comparison is practicable and whether the learning and assessment tasks can be administered consistently. It can provide exploratory descriptive comparisons, not a definitive efficacy conclusion. The [CONSORT extension for randomised pilot and feasibility trials (Eldridge et al., 2016)](https://doi.org/10.1136/bmj.i5239) offers relevant methodological principles, originally developed in trial research. Its emphasis on feasibility and progression is useful by analogy, rather than a claim that Mnemo is a clinical intervention or that every checklist item applies directly.

### Candidate learning material

| Candidate | Possible target | Principal issue |
|---|---|---|
| Chemical elements and atomic numbers | Recall an element's name, chemical symbol and atomic number | Previous chemistry knowledge; numerical and element mappings may overlap semantically |
| Scientific quantities and units | Recall a quantity's symbol, unit and selected numeric facts | Distinguish notation from conceptual understanding; select only well-defined facts |
| Scientific notation or formula list | Reconstruct an expression and identify its components | Formula recall does not establish correct application; letter and element codes may interfere |

A chemistry list is a practical candidate because it has clear scoring targets and related published research. For example, the element helium has symbol He and atomic number 2. An illustrative association might be He to Balloon; a separately learned number-word mapping could represent 2. An imagery relation could help the learner bind the element to its number, but recalling Balloon or the number word is not the final learning target. The test should require the correct scientific information, not merely the mediator. The examples do not define Mnemo defaults or approved research materials.

The three proposed association types (numerical, letter and scientific-symbol) need not all be forced into one exercise. If a separate letter code is redundant with a chemical element code, the protocol should avoid unnecessary double encoding. A pilot of a combined repertoire would assess the package rather than isolate the contribution of every category. A later factorial or component study could address individual contributions. Selection of the list and the role of each mapping type belong to Phase F, with subject-matter input.

### Candidate comparison

| Condition | Learning process |
|---|---|
| A: Direct active learning | Learn the same scientific facts directly, using retrieval opportunities, feedback and distributed sessions. |
| B: Mnemo-assisted active learning | Acquire the defined relevant associations, apply them to the same scientific facts and use comparable retrieval opportunities, feedback and distributed sessions. |

Both conditions should have equivalent instructions, assessment format and, where possible, comparable interface and exposure to target content. Assess baseline scientific knowledge and prior mnemonic experience. Random allocation is a candidate for Phase F; prevent contamination between conditions and blind scoring where feasible. Participant blinding to the strategy may be impractical. Standardise or record permitted mnemonic construction, changes, outside practice and actual time spent. Use a fixed verified study catalogue or a defined policy for personalisation; do not allow uncontrolled live AI generation to alter conditions silently.

Equal target practice and equal total study time answer different questions. Matching the practice opportunities on target content isolates the addition of the repertoire more closely but may give one condition more total time. Matching the entire time budget tests practical efficiency but may reduce the number of target practice opportunities in the mnemonic condition. Choose one primary comparison in Phase F and record both exposure and time. A third arm involving one-off mnemonics without a reusable repertoire could later help distinguish reuse from mnemonic mediation itself. It is not necessary for the first feasibility exercise. Avoid attributing a two-arm package difference to a single component.

## Outcomes and interpretation

| Dimension | Candidate operational measure |
|---|---|
| Feasibility | Recruitment, consent, session completion, follow-up completion, data completeness and technical failures |
| Acceptability | Participant-reported clarity, burden, frustration and willingness to continue |
| Repertoire acquisition | Unaided accuracy and response latency in both cue directions, time to criterion |
| Scientific learning | Correct scientific facts or exact target reconstruction without access to the mnemonic list |
| Retention | Accuracy at a pre-specified delayed test, distinct from immediate performance |
| Efficiency | Total time spent preparing, acquiring, practising and maintaining mappings and learning target content |
| Errors and interference | Incorrect mappings, cross-list intrusions, ordering errors, omissions and assisted responses |
| Near transfer | Independently selected new items or tasks sharing the intended structure |
| Understanding and application | Separately scored explanations or novel problem-solving tasks, if relevant to the selected list |

For a future effectiveness study, delayed unaided target recall is a plausible primary outcome. For a feasibility pilot, protocol completion, usable data and suitability of that outcome may be the primary objectives. Immediate tests can themselves provide retrieval practice, so testing schedules must be comparable across conditions. Avoid ceiling and floor effects through material calibration. Record accuracy and time separately; do not construct an unvalidated composite score. Define whether partial credit or exact reconstruction is appropriate before collecting data. Use descriptive estimates and uncertainty for the pilot, not a significance threshold as the sole progression criterion. A null result does not establish equivalence; a positive result does not establish broad efficacy.

## Reuse, cost and competing hypotheses

A conceptual model can distinguish the initial acquisition cost C from maintenance cost M(n) after n tasks and mean application cost a for each task. If direct learning costs b per comparable task, a hypothetical net time saving is n(b-a) - C - M(n). This model applies only when meaningful outcome quality and retention are comparable. If b is no greater than a or maintenance offsets savings, a time break-even need not occur. Real costs and performance may vary by task, learner, practice and interference. The quantities have not been estimated for Mnemo.

Possible outcomes include improved retention with additional time cost, similar retention with reduced time cost, improved mediator recall without improved scientific recall, no difference, or poorer outcomes due to cognitive load and confusion. All are informative. A single scientific list cannot establish repeated reuse or a long-term break-even. A subsequent longitudinal study with multiple independent tasks and delayed assessments is needed for RQ2 and RQ6. Avoid extrapolating from numerical experts or a short pilot to ordinary users and all domains.

## Research requirements for later development

| Phase | Research-related deliverable |
|---|---|
| F | Define population, specific materials, allocation, comparator, timing, outcome definitions, feasibility progression criteria, analysis and sample size rationale; obtain appropriate methodological and institutional input. |
| G | Implement only the Training and assessment capabilities required by the agreed protocol: answer-before-reveal, feedback, controlled practice schedules, versioned mappings, independent outcome tests and necessary event capture. |
| H | Freeze the research build, materials, catalogue revision, language, scoring rules and protocol configuration. Test the measurement pipeline with synthetic sessions. |
| I | Conduct approved pilot procedures, record deviations and feasibility indicators, describe preliminary learning outcomes and uncertainty, and decide whether and how to proceed. |
| After J | Investigate Dreamscapes and compare alternative scaffolds in a separate study. |

Candidate research events include pseudonymous participant and condition identifiers, task and item versions, cue direction, attempt and response times, correctness, assistance, feedback and session completion. Collect only data necessary to the agreed research question; decide access, consent, withdrawal and retention procedures with institutional guidance before participant recruitment. Keep research data separate from normal application data and the public portfolio demonstration. Avoid sending identifiable participant information to external generation services. The public demo is not a research build. No participant instrumentation or new application code is implemented by this document.

## Proposed scientific positioning and decisions deferred

The project aims to investigate whether the acquisition and reuse of personalised mnemonic associations can support learning of specified material when combined with established practice strategies. Related studies support a rationale for this question without establishing its answer. The first proposed evaluation is intentionally narrow. It is not a test of all mnemonic methods, all learning-list categories, all language combinations or the complete Mnemo product.

Phase F must select the exact scientific list, population, protocol type, comparison conditions, retention delays, scoring rules, sample size, feasibility thresholds, analysis, data governance and any required ethical review. These priorities do not constitute a decision to undertake an experiment or a claim that an institutional partnership already exists. The later study should be preregistered where appropriate before confirmatory data collection. Any commercial or funding description must distinguish anticipated benefits from measured outcomes.

## Reference register

The register preserves the 33 distinct records from the original application/README inventory and 17 targeted additions, including a commentary and a study-methodology reference. These are **50 distinct publication records**, not 50 independently evaluated experiments. Some records also have alternative access links. Labels indicate the provenance of each record, not its quality. A linked citation in the text indicates a discussed source; background records are retained for transparency without attributing unextracted results to them. All 50 record identities were matched to publication records in the final check. The register uses shortened author lists where appropriate and retains the original links for provenance. Titles and selected bibliographic fields have been corrected or supplemented where discrepancies were identified. This does not constitute a complete metadata, retraction, correction or full-text audit. Three background records remain identified but are not relied upon for detailed outcome claims. The 31 links from the frozen application research catalogue and the 11 selected links from the preceding README are all represented here; nine of those links overlap. The app catalogue itself has not been changed. Its brief summaries of Bower and Clark, Pan et al. and Legge et al. should be read alongside the more precise qualifications in this review (same-session cued recall, intensive non-randomised training, and strategy compliance and scoring, respectively).

| No. | Reference | Provenance | Coverage |
|---:|---|---|---|
| 1 | Bower & Clark (1969). [Narrative stories as mediators for serial learning](https://doi.org/10.3758/BF03332778). Psychonomic Science, 14, 181-182. | App + README | Discussed or cited |
| 2 | Borges, Arnold & McClure (1976). [Effect of mnemonic encoding techniques on immediate and delayed serial learning](https://doi.org/10.2466/pr0.1976.38.3.915). Psychological Reports, 38, 915-921. | App | Discussed or cited |
| 3 | Kluger et al. (2022). [Mnemonic scaffolds vary in effectiveness for serial recall](https://doi.org/10.1080/09658211.2022.2052322). Memory, 30, 869-894. | App | Discussed or cited |
| 4 | Miller (1956). [The magical number seven, plus or minus two: Some limits on our capacity for processing information](https://doi.org/10.1037/h0043158). Psychological Review, 63, 81-97. | App | Discussed or cited |
| 5 | Ericsson, Chase & Faloon (1980). [Acquisition of a memory skill](https://doi.org/10.1126/science.7375930). Science, 208, 1181-1182. | App + README | Discussed or cited |
| 6 | Mathy & Feldman (2012). [What's magic about magic numbers? Chunking and data compression in short-term memory](https://doi.org/10.1016/j.cognition.2011.11.003). Cognition, 122, 346-362. | App | Discussed or cited |
| 7 | Bower (1970). [Imagery as a relational organizer in associative learning](https://doi.org/10.1016/S0022-5371(70)80096-2). Journal of Verbal Learning and Verbal Behavior, 9, 529-533. | App + README | Discussed or cited |
| 8 | Wollen & Lowry (1971). [Effects of imagery on paired-associate learning](https://doi.org/10.1016/S0022-5371(71)80055-5). Journal of Verbal Learning and Verbal Behavior, 10, 276-284. | App | Background; detailed extraction pending |
| 9 | Paivio (1967). [Paired-associate learning and free recall of nouns as a function of concreteness, specificity, imagery, and meaningfulness](https://doi.org/10.2466/pr0.1967.20.1.239). Psychological Reports, 20, 239-245. | App | Background; detailed extraction pending |
| 10 | Postman (1978). [Picture-word differences in the acquisition and retention of paired associates](https://pubmed.ncbi.nlm.nih.gov/632757/). Journal of Experimental Psychology: Human Learning and Memory, 4, 146-157. | App | Background; detailed extraction pending |
| 11 | Dresler et al. (2017). [Mnemonic training reshapes brain networks to support superior memory](https://doi.org/10.1016/j.neuron.2017.02.003). Neuron, 93, 1227-1235.e6. | App + README | Discussed or cited |
| 12 | Ondřej (2025). [The method of loci in the context of psychological research: A systematic review and meta-analysis](https://doi.org/10.1111/bjop.12799). British Journal of Psychology, 116, 930-986. | App + README | Discussed or cited |
| 13 | Dunlosky et al. (2013). [Improving students' learning with effective learning techniques: Promising directions from cognitive and educational psychology](https://doi.org/10.1177/1529100612453266). Psychological Science in the Public Interest, 14, 4-58. | App + README | Discussed or cited |
| 14 | Paivio & Csapo (1973). [Picture superiority in free recall: Imagery or dual coding?](https://doi.org/10.1016/0010-0285(73)90032-7). Cognitive Psychology, 5, 176-206. | App | Discussed or cited |
| 15 | Wammes, Meade & Fernandes (2016). [The drawing effect: Evidence for reliable and robust memory benefits in free recall](https://doi.org/10.1080/17470218.2015.1094494). Quarterly Journal of Experimental Psychology, 69, 1752-1776. | App | Discussed or cited |
| 16 | Roediger & Karpicke (2006). [Test-enhanced learning: Taking memory tests improves long-term retention](https://doi.org/10.1111/j.1467-9280.2006.01693.x). Psychological Science, 17, 249-255. | App + README | Discussed or cited |
| 17 | Karpicke & Roediger (2008). [The critical importance of retrieval for learning](https://doi.org/10.1126/science.1152408). Science, 319, 966-968. | App | Discussed or cited |
| 18 | Gonçalves, Muniz & Jaeger (2025). [Retrieval practice versus elaborative encoding: A systematic and meta-analytic review](https://doi.org/10.1007/s10648-025-10076-6). Educational Psychology Review, 37, article 100. | App | Discussed or cited |
| 19 | Donoghue & Hattie (2021). [A meta-analysis of ten learning techniques](https://doi.org/10.3389/feduc.2021.581216). Frontiers in Education, 6, article 581216. | App | Discussed or cited |
| 20 | Cepeda et al. (2006). [Distributed practice in verbal recall tasks: A review and quantitative synthesis](https://doi.org/10.1037/0033-2909.132.3.354). Psychological Bulletin, 132, 354-380. | App + README | Discussed or cited |
| 21 | Cepeda et al. (2008). [Spacing effects in learning: A temporal ridgeline of optimal retention](https://doi.org/10.1111/j.1467-9280.2008.02209.x). Psychological Science, 19, 1095-1102. | App | Discussed or cited |
| 22 | Ruitenburg et al. (2026). [A meta-analysis of the effectiveness and boundary conditions of retrieval practice, distributed practice, and interleaved practice in authentic school classrooms](https://doi.org/10.1007/s10648-026-10225-5). Educational Psychology Review, 38, article 137. | App | Discussed or cited |
| 23 | Pan et al. (2023). [Mnemonic-trained brain tuning to a regular odd-even pattern subserves digit memory in children](https://doi.org/10.1038/s41539-023-00177-8). npj Science of Learning, 8, article 27. | App | Discussed or cited |
| 24 | Hu & Ericsson (2012). [Memorization and recall of very long lists accounted for within the Long-Term Working Memory framework](https://doi.org/10.1016/j.cogpsych.2012.01.001). Cognitive Psychology, 64, 235-266. | App | Discussed or cited |
| 25 | Hu et al. (2009). [Superior self-paced memorization of digits in spite of a normal digit span: The structure of a memorist's skill](https://doi.org/10.1037/a0017395). Journal of Experimental Psychology: Learning, Memory, and Cognition, 35, 1426-1442. | App | Discussed or cited |
| 26 | Yin et al. (2015). [Neural evidence for the use of digit-image mnemonic in a superior memorist: An fMRI study](https://doi.org/10.3389/fnhum.2015.00109). Frontiers in Human Neuroscience, 9, article 109. | App | Discussed or cited |
| 27 | Pan et al. (2017). [ERPs and oscillations during encoding predict retrieval of digit memory in superior mnemonists](https://doi.org/10.1016/j.bandc.2017.06.012). Brain and Cognition, 117, 17-25. | App | Discussed or cited |
| 28 | Roberts, Tran & Fernandes (2025). [Symbolism itself does not improve memory for elements on the periodic table](https://doi.org/10.1038/s41598-025-87612-5). Scientific Reports, 15, 4278. | App | Discussed or cited |
| 29 | Roediger (1980). [The effectiveness of four mnemonics in ordering recall](https://doi.org/10.1037/0278-7393.6.5.558). Journal of Experimental Psychology: Human Learning and Memory, 6, 558-567. | App + README | Discussed or cited |
| 30 | Legge et al. (2012). [Building a memory palace in minutes: Equivalent memory performance using virtual versus conventional environments with the Method of Loci](https://doi.org/10.1016/j.actpsy.2012.09.002). Acta Psychologica, 141, 380-390. | App | Discussed or cited |
| 31 | Wagner et al. (2021). [Durable memories and efficient neural coding through mnemonic training using the method of loci](https://doi.org/10.1126/sciadv.abc7606). Science Advances, 7, eabc7606. | App | Discussed or cited |
| 32 | Paivio (1965). [Abstractness, imagery, and meaningfulness in paired-associate learning](https://doi.org/10.1016/S0022-5371(65)80064-0). Journal of Verbal Learning and Verbal Behavior, 4, 32-38. | README | Discussed or cited |
| 33 | Patton, D'agaro & Gaudette (1991). [The effect of subject-generated and experimentersupplied code words on the phonetic mnemonic system](https://doi.org/10.1002/acp.2350050207). Applied Cognitive Psychology, 5, 135-148. | README | Discussed or cited |
| 34 | Clark and Paivio (1991). [Dual coding theory and education](https://doi.org/10.1007/BF01320076). Educational Psychology Review, 3, 149-210. | Terminology | Discussed or cited |
| 35 | Gobet et al. (2001). [Chunking mechanisms in human learning](https://doi.org/10.1016/S1364-6613(00)01662-4). Trends in Cognitive Sciences, 5, 236-243. | Terminology | Discussed or cited |
| 36 | Wilton and Mathieson (1996). [The supposed effect of interactive imagery in paired associate learning](https://doi.org/10.1080/713755664). | Encoding | Discussed or cited |
| 37 | Patton and Lantzy (1987). [Testing the limits of the phonetic mnemonic system](https://doi.org/10.1002/acp.2350010405). Applied Cognitive Psychology, 1, 263-271. | Encoding | Discussed or cited |
| 38 | Bertsch et al. (2007). [The generation effect: A meta-analytic review](https://doi.org/10.3758/BF03193441). Memory & Cognition, 35, 201-210. | Encoding | Discussed or cited |
| 39 | Sigala (2015). [Effects of memory training or task design? A Commentary on “Neural evidence for the use of digit-image mnemonic in a superior memorist: an fMRI study”](https://pmc.ncbi.nlm.nih.gov/articles/PMC4381622/). Frontiers in Human Neuroscience, 9, 183. DOI: [10.3389/fnhum.2015.00183](https://doi.org/10.3389/fnhum.2015.00183). | Encoding; commentary | Discussed or cited |
| 40 | Cowan (2001). [The magical number 4 in short-term memory: A reconsideration of mental storage capacity](https://doi.org/10.1017/S0140525X01003922). Behavioral and Brain Sciences, 24. | Organisation | Discussed or cited |
| 41 | Twomey and Kroneisen (2021). [The effectiveness of the loci method as a mnemonic device: Meta-analysis](https://doi.org/10.1177/1747021821993457). | Organisation | Discussed or cited |
| 42 | Caplan et al. (2019). [Effectiveness of the method of loci is only minimally related to factors that should influence imagined navigation](https://doi.org/10.1177/1747021819858041). | Organisation | Discussed or cited |
| 43 | Latimier et al. (2021). [A meta-analytic review of the benefit of spacing out retrieval practice episodes on retention](https://doi.org/10.1007/s10648-020-09572-8). Educational Psychology Review, 33, 959-987. | Training | Discussed or cited |
| 44 | Karpicke and Bauernschmidt (2011). [Spaced retrieval: Absolute spacing enhances learning regardless of relative spacing](https://pubmed.ncbi.nlm.nih.gov/21574747/). | Training | Discussed or cited |
| 45 | Rawson and Dunlosky (2011). [Optimizing schedules of retrieval practice for durable and efficient learning: How much is enough?](https://doi.org/10.1037/a0023956). | Training | Discussed or cited |
| 46 | Pan and Rickard (2018). [Transfer of test-enhanced learning: Meta-analytic review and synthesis](https://doi.org/10.1037/bul0000151). Psychological Bulletin, 144, 710-756. | Training | Discussed or cited |
| 47 | Brahler and Walker (2008). [Learning scientific and medical terminology with a mnemonic strategy using an illogical association technique](https://doi.org/10.1152/advan.00083.2007). Advances in Physiology Education, 32, 219-224. | Scientific learning | Discussed or cited |
| 48 | Tullis and Qiu (2022). [Generating mnemonics boosts recall of chemistry information](https://doi.org/10.1037/xap0000350). Journal of Experimental Psychology: Applied, 28, 71-84 (online 2021). | Scientific learning | Discussed or cited |
| 49 | Tullis and Zhang (2026). [Retrieval practice versus generating mnemonics: Implications for study strategy use in chemistry](https://doi.org/10.1037/xap0000544). Journal of Experimental Psychology: Applied, 32, 38-56 (online 2025). | Scientific learning | Discussed or cited |
| 50 | Eldridge et al. (2016). [CONSORT 2010 statement: extension to randomised pilot and feasibility trials](https://doi.org/10.1136/bmj.i5239). BMJ, 355, i5239. | Pilot methodology | Discussed or cited |

Terminology resources (not counted as publications): [APA Dictionary of Psychology: mnemonic](https://dictionary.apa.org/mnemonic), [peg-word mnemonic system](https://dictionary.apa.org/peg-word-mnemonic-system) and [paired-associates learning](https://dictionary.apa.org/paired-associates-learning).
