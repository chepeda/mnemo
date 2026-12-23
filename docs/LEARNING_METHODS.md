# Learning Methods

**Mnemo | A personalised mnemonic learning system**

Application baseline: `v1.0.1`. This document describes the learning concept, scientific terminology and intended use of the three modes. For the evidence review and research agenda, see [Research](RESEARCH.md). For an introduction to the application, see the [README](../README.md).

## Contents

- [Scope and identity](#scope-and-identity)
- [Terminology for the application](#terminology-for-the-application)
- [Conceptual classification](#conceptual-classification)
- [Reusable mnemonic encoding](#reusable-mnemonic-encoding)
- [Applying mnemonic associations](#applying-mnemonic-associations)
- [Practising and retaining associations](#practising-and-retaining-associations)
- [Encode, Connect and Recall](#encode-connect-and-recall)
- [Application modes](#application-modes)
- [Worked examples and recall targets](#worked-examples-and-recall-targets)
- [Naming and claims policy](#naming-and-claims-policy)
- [Learning objectives and boundaries](#learning-objectives-and-boundaries)

## Scope and identity

Mnemo is a personalised, research-informed mnemonic learning system that currently supports reusable mnemonic associations and is intended to combine them with retrieval practice and narrative and spatial memory techniques in its planned modes. Its purpose is to make the construction, practice and application of mnemonic associations accessible within one digital environment.

The constituent approaches are informed by existing research. The effectiveness of their particular integration within Mnemo has not yet been established. Mnemo is not presented as a new scientifically established memory technique, nor as a replacement for conceptual understanding, instruction or domain-specific practice.

The current application implements symbolic encoding through the Mode 1 List Editor. Mode 2 Dreamscapes is planned. Mode 3 Training offers List Trainer and Survival exercises for active recall.

## Terminology for the application

| Term | Working definition |
|---|---|
| Learning item | The information to be remembered, such as a number, letter, scientific symbol or programming expression. |
| Learning value | The specific stored value that identifies a learning item in a list. |
| Mnemonic word | A concrete, imageable verbal label chosen to mediate recall. In the application, a mnemonic symbol is a word, not an image file or emoji. |
| Mental image | A learner's internal representation of the referent, which need not have the same appearance for different learners. |
| Mnemonic association | A learned relationship between a learning item and a mnemonic word or its referent. Saving a mapping does not establish that the learner has acquired it. |
| Mnemonic repertoire | A collection of familiar, reusable associations. This is a descriptive project term, not a standardised psychological construct. |
| Retrieval cue | Information used to prompt recall of another representation or item. A cue's effectiveness depends on learning and context. |
| Peg | A previously learned anchor to which additional target material is attached for later retrieval, often in an ordered list. |
| Mnemonic category | A project classification of candidate mnemonic words, such as General or Fictional Characters. This is not a classification of cognitive mechanisms. |
| Learning list type | A project classification of learning material. |
| Catalogue | An editable, provided collection of candidate mappings. It is not a record of what a learner has already mastered. |

A number, a chemical symbol and a mnemonic word can all be called symbols in different contexts. To avoid ambiguity, use *learning item* for the material to remember and *mnemonic word* for the chosen verbal mediator. Retain the application name *Symbol Lists* and explain its meaning once.

## Conceptual classification

The following grouping is an editorial framework for Mnemo, not an exhaustive or mutually exclusive taxonomy of memory research.

| Concept | Role in the framework | Operational distinction |
|---|---|---|
| Associative learning | General learning process | Establishing a relationship between representations or events. Mnemo focuses on explicit mnemonic associations, not all forms of conditioning. |
| Paired-associate learning | Learning and experimental paradigm | Learning a pair and later producing its partner when cued. |
| Mental imagery / imagery-based encoding | Encoding strategy | Constructing internal representations, sometimes with interacting referents. |
| Dual coding | Theoretical account | Distinguishes verbal and nonverbal representational systems; does not imply that displaying words automatically engages both. |
| Peg-word method | Mnemonic technique | Reusing an acquired anchor to encode additional target material, often with a positional cue. |
| Major System | Phonetic numerical mnemonic technique | Converting digits into consonant sounds and forming verbal mediators. |
| Digit-image mnemonics | Numerical mnemonic technique family | Associating digits or digit groups with imageable referents. The mapping need not be phonetic. |
| Chunking | Memory organisation process or strategy | Grouping or recoding elements into meaningful units; effects depend on learned representations and task. |
| Linking method | Mnemonic technique | Connecting adjacent items so one can cue the next. |
| Story method | Narrative mnemonic technique | Integrating target items in a coherent or memorable story, often preserving order. |
| Method of loci | Spatial mnemonic technique | Attaching targets to distinct locations that can be mentally revisited, commonly in a known sequence. |
| Retrieval practice | Learning strategy | Attempting to retrieve information rather than merely restudying it. |
| Distributed practice | Scheduling principle | Separating learning episodes in time rather than concentrating them together. |

Paired-associate learning follows the [APA definition](https://dictionary.apa.org/paired-associates-learning). The distinction between peg learning and peg use follows the [APA peg-word entry](https://dictionary.apa.org/peg-word-mnemonic-system) and [Roediger (1980)](https://doi.org/10.1037/0278-7393.6.5.558). Imagery and dual coding are related but distinct concepts; see [Bower (1970)](https://doi.org/10.1016/S0022-5371(70)80096-2) and [Clark and Paivio (1991)](https://doi.org/10.1007/BF01320076). Chunking has several meanings in cognitive science; see [Gobet et al. (2001)](https://doi.org/10.1016/S1364-6613(00)01662-4).

## Reusable mnemonic encoding

### Acquiring associations versus applying them

Consider an ordinary, illustrative association between 42 and Elephant. The learner first establishes a cue-response relationship. The stored word is an invitation to imagine an elephant, not a measurement of whether imagery has occurred. The association can then be practised in either direction and applied to other material.

If the learner later uses Elephant to remember an item at position 42, Elephant functions as a peg in the classical sense. If the learner uses Elephant to represent the number 42 in a digit sequence, the application is more specifically a digit-image mnemonic. Both uses can draw on the same repertoire, but the tasks and recall targets differ.

The most appropriate general description of the ordinary list feature is *personalised mnemonic associations*, with *peg-inspired mnemonic encoding* where the intention is to acquire reusable anchors. The presence of a mapping alone does not constitute a complete classical peg-word task.

### Arbitrary and phonetic mappings

Ordinary Symbol Lists allow associations without a mandatory sound-based numerical code. A learner may choose words using personal relevance, semantic similarity, visual resemblance, phonetic similarity or arbitrary preference. A concrete word is a candidate mediator; its suitability depends on the learner and task.

The Major System uses configurable consonant-sound assignments to derive or evaluate numerical word encodings. For example, Puppe can represent 99 under the documented German default profile. The application allows advisory sound-code mismatches for manual entries, so not every stored Major word must conform to the phonetic rule. The German-primary list has an editable starter catalogue with optional English fallback. The separate English-primary list is built manually. Major System word languages are configured independently of the interface language. Dedicated catalogues for each supported language combination are planned, as are further mnemonic categories and learning list types.

The Major System and digit-image mnemonics overlap when a phonetic word is visualised and used to remember a digit sequence. They are not identical: a digit-image association need not obey a phonetic system. [Patton et al. (1991)](https://doi.org/10.1002/acp.2350050207) and [Pan et al. (2023)](https://doi.org/10.1038/s41539-023-00177-8) are relevant starting points for the separate evidence review.

### Provision, personalisation and practice

Distinguish learner-created mappings, supplied default mappings, AI-suggested mappings accepted by the learner, and modified supplied mappings. Origin and subsequent familiarity are different variables. Personalisation is a design option, not proof of superior retention. Predefined catalogues may reduce preparation time, but the associations still need to be learned. Artificial intelligence supplies candidate words; it is not a cognitive learning mechanism or evidence of memory improvement.

## Applying mnemonic associations

### Associative and visual encoding

To acquire a mapping, identify the learning item, choose a concrete word and deliberately establish an association between the two. The word can evoke a mental image or a verbal or semantic relationship. For example, a learner might connect He with a balloon by thinking of helium. For an arbitrary number-word mapping, the link itself needs practice. If the word subsequently cues a different target, that additional relationship must also be learnt.

Mental imagery is not the same as seeing a picture on a screen. Interacting imagined referents may help encode relations; merely imagining two isolated objects may be less useful for learning their relationship. Distinctiveness also matters: different labels can still evoke confusingly similar scenes. Dual coding is a theoretical account of verbal and nonverbal representation, not a requirement that every learner use vivid visual imagery. See [Research: encoding](RESEARCH.md#associative-learning-and-mental-imagery).

### Chunking and numerical recoding

Chunking is the organisation of several elements into a functional unit. Segmentation is an observable operation, whereas successful chunking is a cognitive process. The two must not be equated. For example, 074208321459 can be segmented into six two-digit groups (07, 42, 08, 32, 14, 59) or four three-digit groups (074, 208, 321, 459). A familiar mnemonic association may help a learner treat each group as a single unit. Leading zeroes must be preserved in the task and recovered when decoding. This illustration does not show that the learner actually has six or four chunks in memory. A three-digit repertoire also introduces a larger acquisition cost, and a two-word reserve entry is not necessarily processed as a single chunk.

A learner can use two-digit or three-digit codes if the relevant mappings are available and sufficiently familiar. The current Major catalogue covers 1,000 positions from 0 to 999, including structured two-word reserve entries. Larger repertoires require more preparation; they are not automatically more efficient. See [Major System](MAJOR_SYSTEM.md) for technical details and [Research: chunking](RESEARCH.md#chunking-and-numerical-recoding).

### Linking and story methods

A link method connects successive representations; a story method organises representations within a broader meaningful sequence. They overlap. For example, an elephant launches a rocket which lands on a piano (local links); a story about an elephant travelling to the moon in a rocket controlled by a piano gives a broader narrative context. These are illustrative instructions, not tested materials. In a chain, failure to retrieve a link may disrupt later recall. A narrative could offer additional contextual cues, but can also introduce irrelevant details, order errors or interference.

When exact order matters, define a consistent way to reconstruct each representation. A compelling story alone does not ensure the recovery of every item or its correct position. The target is the original information, not the story itself. See [Research: narrative linking](RESEARCH.md#narrative-and-associative-linking).

### Loci and mnemonic scaffolds

The method of loci associates learning items with distinct spatial locations, commonly visited mentally along an ordered route. For example, a learner can place a lighthouse at the entrance, an elephant in the hall and a rocket in the garden, then reconstruct their order by revisiting the locations. A mnemonic scaffold is a broader prepared retrieval structure: it may be spatial, bodily or narrative. The key distinction is between a structure used to cue new targets and a story created to connect the targets themselves.

A place need not have been familiar for years to serve as a cue. A free imagined scene without distinct retrievable places may be useful for narrative or imagery encoding, but it is not necessarily a loci procedure. Dreamscapes is intended to explore such flexibility, with explicit ordering where required. See [Research: flexible scaffolds](RESEARCH.md#flexible-spatial-and-non-spatial-scaffolds).

## Practising and retaining associations

| Term | Working meaning | Relevance to Mnemo |
|---|---|---|
| Active recall | Attempting to retrieve information rather than merely viewing it | Recall the mnemonic word from a learning value, or the reverse |
| Retrieval practice | Deliberate use of retrieval opportunities to learn | Repeated low-stakes practice |
| Testing effect | Retention benefit of prior testing relative to a specified comparison | An empirical result, not a guarantee of success |
| Distributed practice | Practice episodes separated in time | Avoid concentrating all repetitions in one session |
| Spaced repetition | A practical scheduling approach for repeated study or retrieval | A possible feature of Mode 3 |
| Spaced retrieval practice | Retrieval opportunities distributed in time | Combine recall, feedback and later review |
| Successive relearning | Retrieval to a criterion across separated sessions | Candidate approach to durable mapping mastery |
| Transfer | Performance on tasks different from those practised | Apply learnt mappings to new sequences or domain-specific problems |

Retrieval practice specifies how learning is practised; spacing specifies when. Either can be used without the other. Recognition, cued recall, free recall and ordered recall measure different abilities. A multiple-choice question can involve retrieval, but identifying a displayed answer does not establish that the learner can independently produce it. A correct answer should be recorded separately from confidence, hints and subsequent correction. Repeated failure is not a desirable outcome in itself; adequate encoding and appropriate support matter.

### Example of a practice cycle

1. Study the learning value and mnemonic word and establish a meaningful relationship.
2. Hide the answer and attempt an independent response.
3. Compare the response with the stored mapping; correct errors and re-encode if needed.
4. Attempt retrieval again and practise the reverse direction separately where relevant.
5. Return to the item after a meaningful interval and assess recall without assistance.
6. Apply the association to new target material and reconstruct the target independently.

This is an illustrative practice pattern, not a validated protocol or an existing Training feature. Spaced review can use fixed or adaptive intervals; the scheduling method, mastery criteria and feedback rules remain to be designed. One correct response does not demonstrate long-term retention. The evidence and alternative scheduling approaches are described in [Research: distributed practice](RESEARCH.md#distributed-practice-and-the-timing-of-review).

## Encode, Connect and Recall

These are three complementary design principles, not mandatory stages, independent scientific interventions or a new theory of memory.

| Principle | Intended activity | Related concepts |
|---|---|---|
| Encode | Establish or retrieve a meaningful representation of a learning item. | Association, paired associates, imagery, phonetic recoding. |
| Connect | Relate representations to each other or to a retrieval structure. | Linking, story construction, spatial anchors, chunking where applicable. |
| Recall | Attempt to reconstruct the target without simply reading its answer. | Cued recall, serial recall, retrieval practice and distributed practice. |

Retrieving a previously learned mapping while encoding a new sequence is already an act of recall. Connecting items may occur during initial learning, and a failed retrieval may prompt re-encoding. The principles interact rather than prescribe a rigid sequence.

## Application modes

### Mode 1: List Editor (implemented)

Build and maintain a personal repertoire of mnemonic associations using ordinary lists or the Major System. Optional AI suggestions and provided Major catalogues are practical supports. Configurable inheritance can reuse selected shared operator associations across related lists. These features manage candidate associations; they do not by themselves establish learning or measure retention.

### Mode 2: Dreamscapes (planned)

Support learner-designed narrative and imagined spatial environments in which established or newly formed mnemonic representations can be related to one another. A route with distinct locations used as retrieval cues is loci-inspired. A narrative without stable spatial anchors is better described as a story or linking technique. A Dreamscape may combine both. Classical loci methods do not necessarily require real-world environments: [Legge et al. (2012)](https://doi.org/10.1016/j.actpsy.2012.09.002) investigated newly studied virtual environments. Its interpretation depends on strategy compliance and scoring; see [Research: flexible scaffolds](RESEARCH.md#flexible-spatial-and-non-spatial-scaffolds). It is a precedent, not a direct test of freely imagined Dreamscapes or a formal demonstration of equivalence. The exact interface and learning protocol remain open. No virtual reality or generative imagery feature is implied by the mode name.

### Mode 3: Training

Use a single script to learn a sequence, then combine cases or kana to practise distinguishing similar cues. Reverse number practice accepts each associated string once and waits for the full group. A direct retry keeps the original first attempt score.

Survival measures memorization until early recall or the deadline. Recall includes time spent in confirmation and editing. Averages count attempted rounds including a confirmed failure. Total elapsed time can also include pauses between levels. A confirmation hint counts as assistance.

Practise learning-item-to-word and word-to-learning-item recall, with answer withholding and appropriate feedback. These directions should be evaluated separately, because success in one does not establish success in the other. The mode is intended to support sequence learning and application of acquired associations to new learning material. Distributed practice concerns when sessions occur; retrieval practice concerns what the learner does during a session. Spaced repetition is the planned practical implementation of distributed review, not a currently implemented scheduling algorithm. See [Dunlosky et al. (2013)](https://doi.org/10.1177/1529100612453266).

## Worked examples and recall targets

### Numerical sequence

Use the existing illustrative mappings 07 = Lighthouse, 42 = Elephant and 08 = Rocket. These are not Major encodings or prescribed defaults. The leading zeroes are part of the target sequence; the corresponding ordinary learning values are 7 and 8.

1. Segment `074208` as `07 | 42 | 08`.
2. Retrieve the established mnemonic words and imagine their referents.
3. Imagine an elephant on a lighthouse launching a rocket. To recover the sequence in the correct order, deliberately reconstruct lighthouse, elephant, rocket rather than relying on the grammatical order of the sentence.
4. Decode each image into its two-digit group and reconstruct `074208` without looking at the target.

The learner may instead connect each image to a distinct successive location. Segmentation is an instruction; successful chunking is a cognitive outcome or process that cannot be inferred merely from the presence of separators. A learned association may help make a digit group a familiar unit. The narrative may also support organisation and retrieval. Neither effect is guaranteed. See [Gobet et al. (2001)](https://doi.org/10.1016/S1364-6613(00)01662-4) and [Bower and Clark (1969)](https://doi.org/10.3758/BF03332778).

### Learning scientific notation

For He, a learner might choose Balloon as a mnemonic word and imagine a helium-filled balloon. The association may help cue the name helium if that relationship is deliberately learned, but recalling Balloon alone is not equivalent to recalling helium, its atomic number, chemical properties or conceptual knowledge. An evaluation must specify the target: recognising the symbol, recalling the name, recalling a factual property or applying knowledge. The example is illustrative, not a default mapping or tested lesson.

## Naming and claims policy

Use the existing project subtitle *A personalised mnemonic learning system*. For research contexts, prefer *research-informed mnemonic learning system* or *an integrated approach to personalised mnemonic encoding and retrieval practice* (explicitly mark planned components). For the central idea, use *reusable mnemonic associations* or *personalised mnemonic encoding* as descriptive terms.

*Symbolic Encoding System* may be defined as a project-specific label if desired, but targeted searches did not establish it as the conventional name of the particular mnemonic method implemented by Mnemo. The wording is also used in unrelated contexts, including communication theory. This is a provisional search finding, not proof that the phrase has never been used in mnemonic research. Do not introduce the acronym SES as a recognised scientific method, or make novelty or priority claims based on this search. Naming remains a project decision.

Prefer claims about implemented functionality and intended mechanisms. Avoid claims that Mnemo increases general intelligence, memory capacity, learning speed, academic achievement or neural efficiency until suitable evidence exists. Distinguish memorising a mediator, remembering target material, retaining it over time and transferring knowledge to a different task. Treat training time, interference, usability and individual imagery differences as potential moderators and costs.

## Learning objectives and boundaries

A useful distinction is between a mapping being available, being independently retrievable, being retained over a specified delay, and being successfully applied to new material. These are potential evaluation objectives, not a validated progression model. Learners can forget an association or need to revise it; editing a word may invalidate earlier practice data.

| Objective | Example assessment |
|---|---|
| Mapping acquisition | Recall Elephant from 42 without seeing the answer. |
| Reverse retrieval | Recover 42 from Elephant. |
| Ordered application | Reconstruct an unfamiliar digit sequence exactly. |
| Retention | Repeat an independent test after a defined delay. |
| Domain knowledge | Recall the correct scientific fact rather than only its mnemonic. |
| Understanding and transfer | Explain a concept or solve a new domain task. |
| Efficiency | Compare time and effort including initial acquisition and maintenance. |

The learning methods can be combined, but their effects cannot simply be added. Mnemo supports preparation and personal choice; its planned exercises will explore further learning activities. The scientific basis, methodological limitations and proposed evaluations are in [Research](RESEARCH.md). The development sequence is set out in the [roadmap](ROADMAP.md).
