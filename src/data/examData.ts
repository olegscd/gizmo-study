import type { ExamQuestion, LabCaseStudy } from '../types';

export const MOCK_EXAM_QUESTIONS: ExamQuestion[] = [
  // =========================================================================
  // Section A: Carbohydrates (Q1–Q15)
  // =========================================================================
  {
    id: 'q1',
    section: 'Carbohydrates',
    topic: 'Monosaccharide Classification & Stereoisomers',
    question:
      'An open-chain monosaccharide has the molecular formula C₆H₁₂O₆ and contains a ketone carbonyl group at C-2. How is this sugar classified, and how many open-chain stereoisomers are theoretically possible?',
    choices: [
      'Aldohexose; 16 stereoisomers',
      'Ketohexose; 16 stereoisomers',
      'Ketohexose; 8 stereoisomers',
      'Ketopentose; 4 stereoisomers',
    ],
    correctIndex: 2,
    explanation:
      'A 6-carbon sugar with a C-2 ketone is a ketohexose. Only C-3, C-4, and C-5 are chiral (n = 3; C-1 is –CH₂OH and C-2 is C=O), giving 2³ = 8 open-chain stereoisomers (compared with 2⁴ = 16 for an aldohexose).',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q2',
    section: 'Carbohydrates',
    topic: 'Fischer Stereochemical Relationships',
    question:
      'Consider two open-chain D-aldohexoses represented in standard Fischer projections (C-1 aldehyde at top, C-6 –CH₂OH at bottom):\n• Sugar X: C-2 (OH right), C-3 (OH left), C-4 (OH left), C-5 (OH right)\n• Sugar Y: C-2 (OH left), C-3 (OH left), C-4 (OH right), C-5 (OH right)\nWhat is the exact stereochemical relationship between Sugar X and Sugar Y?',
    choices: [
      'Enantiomers',
      'C-2 epimers',
      'Anomers',
      'Diastereomers that are neither epimers nor enantiomers',
    ],
    correctIndex: 3,
    explanation:
      'Comparing chiral centers directly: C-2 differs (R vs. L), C-3 matches (L vs. L), C-4 differs (L vs. R), and C-5 matches (R vs. R). They differ at 2 of 4 chiral centers—neither all 4 (enantiomers) nor exactly 1 (epimers)—so they are non-epimeric diastereomers (specifically D-galactose and D-mannose).',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q3',
    section: 'Carbohydrates',
    topic: 'Anomers & Cyclization',
    question:
      'Which pair of stereoisomers differs in configuration only at the newly formed hemiacetal (or hemiketal) carbon created upon cyclization?',
    choices: [
      'D-Glucose and L-glucose',
      'D-Glucose and D-mannose',
      'α-D-Glucopyranose and β-D-glucopyranose',
      'D-Galactose and D-fructose',
    ],
    correctIndex: 2,
    explanation:
      'Anomers (α and β) are cyclic diastereomers (C-1 epimers for aldoses, C-2 for 2-ketoses) differing solely at the newly created hemiacetal/hemiketal anomeric carbon.',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q4',
    section: 'Carbohydrates',
    topic: 'Fischer-to-Haworth Conversion',
    question:
      'When converting a standard Fischer projection of a D-aldohexose into a standard Haworth pyranose projection (ring oxygen at the upper right, C-1 on the far right):',
    choices: [
      'The C-6 –CH₂OH group points downward, and the β-anomer has the C-1 –OH pointing upward.',
      'The C-6 –CH₂OH group points upward, and groups on the right in the Fischer projection (C-2, C-3, C-4) point downward in the Haworth projection.',
      'The C-6 –CH₂OH group points upward, and the α-anomer has the C-1 –OH pointing upward (cis to C-6).',
      'Groups on the left in the Fischer projection (C-2, C-3, C-4) point downward in the Haworth projection regardless of D/L configuration.',
    ],
    correctIndex: 1,
    explanation:
      'In standard Haworth conventions for D-sugars, the C-6 –CH₂OH group points UP. Groups on the right in the Fischer projection (C-2, C-3, C-4) point DOWN, and groups on the left point UP. For D-sugars, α has C-1 –OH trans (DOWN) and β has C-1 –OH cis (UP) relative to C-6.',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q5',
    section: 'Carbohydrates',
    topic: 'Disaccharide Linkages & Reducing Character',
    question:
      'Which of the following disaccharides is correctly matched with its monosaccharide subunits, glycosidic linkage, and reducing character?',
    choices: [
      'Maltose: D-Glc(α1→4)D-Glc; non-reducing',
      'Lactose: D-Gal(β1→4)D-Glc; reducing',
      'Sucrose: D-Glc(α1→4)D-Fru; reducing',
      'Cellobiose: D-Glc(α1→6)D-Glc; non-reducing',
    ],
    correctIndex: 1,
    explanation:
      'Lactose is D-Gal(β1→4)D-Glc; C-1 of the glucose unit remains a free hemiacetal capable of opening to an aldehyde, making lactose reducing. Maltose is α(1→4) and reducing; sucrose is α1↔2β and non-reducing; cellobiose is β(1→4) and reducing.',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q6',
    section: 'Carbohydrates',
    topic: 'Sucrose Non-Reducing Mechanism',
    question:
      'Why is sucrose a non-reducing disaccharide even though both of its constituent monosaccharides (D-glucose and D-fructose) are reducing sugars?',
    choices: [
      'Neither glucose nor fructose can form an enediol in alkaline medium once they are cyclized.',
      'Its α1↔2β glycosidic bond locks both anomeric carbons (C-1 of glucose and C-2 of fructose), preventing ring opening to a free carbonyl group.',
      'It forms a tightly packed helical structure that sterically blocks Cu²⁺ ions from approaching the ring.',
      "Sucrose contains only ketose units, and ketoses cannot be oxidized by Benedict's reagent.",
    ],
    correctIndex: 1,
    explanation:
      'Because both anomeric carbons (C-1 of glucose and C-2 of fructose) participate in the α1↔2β glycosidic bond, neither ring is a hemiacetal or hemiketal; neither can open to form an oxidizable carbonyl group without prior hydrolysis.',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q7',
    section: 'Carbohydrates',
    topic: 'Monitoring Starch Acid Hydrolysis',
    question:
      "During the acid hydrolysis of starch monitored over time with iodine (I₂/KI) and Benedict's reagent, which sequence of observations best reflects the transition from intact starch to partial hydrolysis to complete hydrolysis?",
    choices: [
      "Iodine remains blue-black throughout; Benedict's turns brick-red immediately.",
      "Iodine shifts from blue-black → reddish-brown → colorless/amber; Benedict's shifts from negative (blue) → progressively stronger brick-red precipitate.",
      "Iodine shifts from colorless → blue-black; Benedict's shifts from brick-red → blue.",
      "Iodine shifts from blue-black → blue-green; Benedict's remains negative because glucose is released in its α-pyranose form.",
    ],
    correctIndex: 1,
    explanation:
      "Intact amylose helices bind I₃⁻ to give blue-black; partial acid hydrolysis shortens chains into erythrodextrins (reddish-brown) and achrodextrins (colorless) while generating new reducing ends (progressively stronger Benedict's test); complete hydrolysis yields pure D-glucose (colorless/amber iodine, strong brick-red Benedict's).",
    relatedDeckId: 'carb-hydrolysis',
  },
  {
    id: 'q8',
    section: 'Carbohydrates',
    topic: 'Enzymatic vs. Acid Hydrolysis',
    question:
      'Why does enzymatic hydrolysis of amylopectin by salivary or pancreatic α-amylase yield a different product mixture than complete acid hydrolysis?',
    choices: [
      'Acid randomly cleaves only α(1→6) bonds, whereas α-amylase cleaves both α(1→4) and α(1→6) bonds to yield pure glucose.',
      'α-Amylase specifically hydrolyzes internal α(1→4) linkages—yielding maltose, maltotriose, and branched α-limit dextrins—whereas complete acid hydrolysis non-selectively cleaves all α(1→4) and α(1→6) bonds to yield free D-glucose.',
      'α-Amylase converts D-glucose into D-fructose during cleavage, whereas acid hydrolysis yields only D-galactose.',
      'Complete acid hydrolysis stops at maltose because disaccharides are resistant to strong mineral acids.',
    ],
    correctIndex: 1,
    explanation:
      'α-Amylase is an endoglycosidase specific for internal α(1→4) bonds and cannot cleave α(1→6) branch points or terminal linkages adjacent to branches, leaving maltose, maltotriose, and α-limit dextrins. Complete acid hydrolysis cleaves both α(1→4) and α(1→6) linkages non-selectively to free D-glucose.',
    relatedDeckId: 'carb-hydrolysis',
  },
  {
    id: 'q9',
    section: 'Carbohydrates',
    topic: 'Polysaccharide Structure–Function Relationships',
    question:
      'Which statement accurately links polysaccharide structure to biological function across kingdoms?',
    choices: [
      'Cellulose uses α(1→4) linkages to form a compact coil ideal for rapid enzymatic mobilization in plant cell walls.',
      'Glycogen has fewer α(1→6) branch points than amylopectin so that animals can store glucose more slowly over long periods.',
      'Bacterial peptidoglycan consists of alternating β(1→4)-linked N-acetylglucosamine (NAG) and N-acetylmuramic acid (NAM) chains cross-linked by short peptides, providing rigid structural protection against osmotic lysis.',
      'Amylose is extensively cross-linked by covalent peptide bridges, explaining why plant starch is insoluble in boiling water.',
    ],
    correctIndex: 2,
    explanation:
      'Peptidoglycan uses β(1→4)-linked NAG–NAM backbones cross-linked by short oligopeptides to create a rigid covalent mesh around bacteria. Cellulose uses β(1→4) straight ribbons; glycogen is more highly branched than amylopectin for faster mobilization; amylose has no peptide bridges.',
    relatedDeckId: 'carb-structure',
  },
  {
    id: 'q10',
    section: 'Carbohydrates',
    topic: 'Selective Solubility in Starch Isolation',
    question:
      'During the laboratory isolation of starch from grated potato tubers, cold distilled water is used to suspend and wash the homogenate before decanting and filtering through cheesecloth. What property makes this separation effective?',
    choices: [
      'Starch dissolves rapidly in cold water while cellular proteins and low-molecular-weight sugars precipitate out.',
      'Native starch granules are dense and insoluble in cold water, allowing water-soluble sugars, salts, and soluble proteins to be washed away while coarse fibrous cell-wall debris is retained on the cloth.',
      'Cold water hydrolyzes cellulose into soluble glucose while leaving starch intact.',
      'Starch selectively forms an insoluble covalent complex with dissolved oxygen in cold water.',
    ],
    correctIndex: 1,
    explanation:
      'Native starch granules are dense, semi-crystalline, and insoluble in cold water. Suspending grated tissue in cold water dissolves soluble sugars, salts, and soluble proteins so they can be decanted away, while cheesecloth traps coarse insoluble fibrous cell-wall debris (cellulose) and lets dense starch granules pass into the filtrate to settle.',
    relatedDeckId: 'carb-hydrolysis',
  },
  {
    id: 'q11',
    section: 'Carbohydrates',
    topic: "Barfoed's Test Kinetics",
    question:
      "A carbohydrate sample gives a violet ring in Molisch's test, a brick-red precipitate in Benedict's test, and a brick-red precipitate within 2 minutes in Barfoed's test. Which chemical conclusion is best supported by the Barfoed's test result specifically?",
    choices: [
      'The sugar must be a ketose rather than an aldose.',
      'The sugar is a reducing monosaccharide, because the weakly acidic copper(II) acetate medium slows reduction enough that reducing disaccharides require much longer heating to react.',
      'The sugar is a pentose that rapidly dehydrates to furfural.',
      'The sugar is a polysaccharide that has formed a coordination complex with acetate ions.',
    ],
    correctIndex: 1,
    explanation:
      "Barfoed's reagent uses cupric acetate in dilute acetic acid (weakly acidic). Lowering pH slows enediol formation and oxidation kinetics so that monosaccharides reduce Cu²⁺ rapidly (1–3 min), whereas reducing disaccharides react much more slowly (often only after prolonged heating initiates acid hydrolysis).",
    relatedDeckId: 'carb-tests',
  },
  {
    id: 'q12',
    section: 'Carbohydrates',
    topic: "Seliwanoff's Test & Reaction Time",
    question:
      "When performing Seliwanoff's test, why is reaction time critical when distinguishing a ketose from an aldose?",
    choices: [
      'Aldoses react instantaneously to give a cherry-red color that fades after 2 minutes, whereas ketoses turn red only after 10 minutes.',
      'Ketoses dehydrate to 5-hydroxymethylfurfural (5-HMF) much more rapidly in hot concentrated HCl than aldoses do; prolonged heating eventually dehydrates aldoses as well, producing a false-positive pink/red color.',
      'Resorcinol decomposes into a blue pigment after 30 seconds in the presence of ketoses.',
      "Seliwanoff's reagent oxidizes aldoses first and only reduces ketoses after the HCl evaporates.",
    ],
    correctIndex: 1,
    explanation:
      "Seliwanoff's test differentiates ketoses from aldoses by rate of dehydration in hot concentrated HCl: ketoses dehydrate rapidly to 5-HMF (condensing with resorcinol to give deep cherry-red within ~1–2 min), whereas aldoses dehydrate slowly and will eventually produce pink/red color if overheated.",
    relatedDeckId: 'carb-tests',
  },
  {
    id: 'q13',
    section: 'Carbohydrates',
    topic: "Bial's Pentose Test",
    question:
      'Which laboratory test operates primarily by dehydration to furfural followed by condensation with orcinol in the presence of FeCl₃ to specifically identify pentoses?',
    choices: ["Benedict's test", "Bial's test", "Lugol's iodine test", 'Mucic acid test'],
    correctIndex: 1,
    explanation:
      "Bial's test (orcinol + FeCl₃ in concentrated HCl) dehydrates pentoses to furfural, which condenses with orcinol in the presence of Fe³⁺ to yield a characteristic blue-green complex. Hexoses yield 5-HMF, giving muddy yellow-brown colors.",
    relatedDeckId: 'carb-tests',
  },
  {
    id: 'q14',
    section: 'Carbohydrates',
    topic: 'Nitric Acid Oxidation & Mucic Acid Test',
    question:
      'Treatment of D-galactose with concentrated nitric acid (HNO₃) yields an insoluble white crystalline precipitate (mucic acid), whereas D-glucose treated identically gives a water-soluble product. What chemical reaction occurs at the carbon skeleton in this test?',
    choices: [
      'Selective oxidation of only C-1 to form an aldonic acid.',
      'Selective oxidation of only C-6 to form a uronic acid.',
      'Strong oxidation of both C-1 and C-6 to carboxylic acid groups, forming an aldaric acid; galactaric acid is optically inactive (meso/symmetrical) and poorly soluble in water.',
      'Alkaline epimerization at C-2 followed by precipitation of sodium enolate salts.',
    ],
    correctIndex: 2,
    explanation:
      'Hot concentrated HNO₃ oxidizes both the C-1 aldehyde and C-6 primary alcohol to –COOH groups, producing an aldaric acid. Galactaric acid (mucic acid) has an internal plane of symmetry (meso), packs tightly in a crystal lattice, and precipitates out of water, whereas glucaric acid is unsymmetrical and stays dissolved.',
    relatedDeckId: 'carb-reactions',
  },
  {
    id: 'q15',
    section: 'Carbohydrates',
    topic: "Copper Chelation in Benedict's & Fehling's Reagents",
    question:
      "What is the essential role of sodium citrate in Benedict's reagent (or potassium sodium tartrate in Fehling's reagent)?",
    choices: [
      'It acts as the primary oxidizing agent that converts aldehydes into carboxylic acids.',
      'It lowers the pH below 5 so that disaccharides cannot react.',
      'It chelates Cu²⁺ ions in solution, preventing them from precipitating as insoluble Cu(OH)₂ in the alkaline medium until a reducing sugar reduces them to Cu₂O.',
      'It dehydrates hexoses into 5-hydroxymethylfurfural so that condensation can occur.',
    ],
    correctIndex: 2,
    explanation:
      "In alkaline solution, uncomplexed Cu²⁺ would immediately precipitate as insoluble blue Cu(OH)₂ (converting to black CuO on heating). Citrate (Benedict's) and tartrate (Fehling's) chelate Cu²⁺ in a soluble blue complex, keeping it available for reduction to brick-red Cu₂O.",
    relatedDeckId: 'carb-reactions',
  },

  // =========================================================================
  // Section B: Lipids (Q16–Q30)
  // =========================================================================
  {
    id: 'q16',
    section: 'Lipids',
    topic: 'Omega Nomenclature & Hydrogenation',
    question:
      'A naturally occurring all-cis polyunsaturated fatty acid is designated 18:3(Δ9,12,15). Which omega (ω) family does it belong to, and how many moles of H₂ are required to completely hydrogenate 1 mole of this free fatty acid?',
    choices: [
      'ω-3 family; 3 moles H₂',
      'ω-6 family; 3 moles H₂',
      'ω-9 family; 1.5 moles H₂',
      'ω-3 family; 6 moles H₂',
    ],
    correctIndex: 0,
    explanation:
      'Total carbons = 18 and the last double bond starts at C-15 (between C-15 and C-16). Counting from the methyl end: 18 − 15 = 3, placing it in the ω-3 family (α-linolenic acid). Three C=C double bonds require 3 moles of H₂ per mole of fatty acid for complete hydrogenation.',
    relatedDeckId: 'lipid-fa',
  },
  {
    id: 'q17',
    section: 'Lipids',
    topic: 'Iodine Number & Unsaturation',
    question:
      'Two lipid samples are tested for iodine number (grams of I₂ absorbed per 100 g of lipid):\n• Sample 1: Iodine number = 135\n• Sample 2: Iodine number = 32\nWhich prediction about their physical and chemical behavior is most accurate?',
    choices: [
      'Sample 1 contains predominantly long-chain saturated fatty acids and is solid at room temperature.',
      'Sample 1 has a higher degree of carbon–carbon unsaturation, requires more H₂ for complete hydrogenation, and is more likely to remain liquid at room temperature than Sample 2.',
      'Sample 2 has more cis double bonds, disrupting crystal packing and lowering its melting point relative to Sample 1.',
      'Iodine number measures chain length rather than double bonds, so Sample 1 must have longer chains than Sample 2.',
    ],
    correctIndex: 1,
    explanation:
      'Iodine adds stoichiometrically across C=C double bonds. A higher iodine number (135 vs. 32) directly indicates a greater degree of unsaturation, higher H₂ uptake upon hydrogenation, poorer chain packing, lower melting point, and greater tendency to be liquid at room temperature.',
    relatedDeckId: 'lipid-fa',
  },
  {
    id: 'q18',
    section: 'Lipids',
    topic: 'Cis Double Bonds & Melting Point',
    question:
      'Why does introducing a single cis double bond into an 18-carbon fatty acid (stearic acid, 18:0 → oleic acid, 18:1 Δ9) decrease its melting point by more than 50 °C?',
    choices: [
      'The double bond decreases the molecular weight by 2 Da, drastically lowering gravitational attraction.',
      'The rigid cis kink prevents hydrocarbon chains from packing closely together, weakening intermolecular van der Waals (London dispersion) forces.',
      'The double bond converts the hydrophobic tail into a strong hydrogen-bond donor.',
      'Cis fatty acids spontaneously hydrolyze into water-soluble fragments near room temperature.',
    ],
    correctIndex: 1,
    explanation:
      'A cis double bond introduces a rigid ~30° bend (kink) in the hydrocarbon chain, preventing tight parallel packing and dramatically reducing intermolecular van der Waals (London dispersion) forces, thus sharply lowering the melting point.',
    relatedDeckId: 'lipid-fa',
  },
  {
    id: 'q19',
    section: 'Lipids',
    topic: 'Sphingolipid vs. Glycerophospholipid Backbone',
    question:
      'Which structural feature definitively distinguishes a sphingolipid from a glycerophospholipid?',
    choices: [
      'Sphingolipids contain a 3-carbon glycerol backbone linked by two ester bonds to fatty acids.',
      'Sphingolipids are built on a long-chain amino alcohol backbone (sphingosine) with a fatty acid attached via an amide bond to form ceramide.',
      'Sphingolipids never contain phosphate or choline groups.',
      'Sphingolipids are composed of four fused hydrocarbon rings derived from isoprene units.',
    ],
    correctIndex: 1,
    explanation:
      'Glycerophospholipids use a 3-carbon glycerol backbone with fatty acids attached by ester bonds; sphingolipids use an 18-carbon sphingosine amino alcohol backbone with a fatty acid attached via an amide bond at C-2 to form ceramide.',
    relatedDeckId: 'lipid-classes',
  },
  {
    id: 'q20',
    section: 'Lipids',
    topic: 'Glycosphingolipids (Cerebrosides)',
    question:
      'A membrane lipid consists of a ceramide core linked via a β-glycosidic bond at C-1 to a single D-galactose residue (with no phosphate group). To which lipid class does this molecule belong?',
    choices: [
      'Glycerophospholipid (phosphatidylinositol)',
      'Glycosphingolipid (cerebroside)',
      'Neutral glycerolipid (monoacylglycerol)',
      'Steroid glycoside',
    ],
    correctIndex: 1,
    explanation:
      'A cerebroside is a neutral glycosphingolipid consisting of ceramide linked to a single monosaccharide (glucose or galactose) via a β-glycosidic bond, with no phosphate group.',
    relatedDeckId: 'lipid-classes',
  },
  {
    id: 'q21',
    section: 'Lipids',
    topic: 'Glycerophospholipid Head Groups',
    question:
      'Which list correctly matches each glycerophospholipid to the polar head group esterified to the phosphate of phosphatidic acid?',
    choices: [
      'Phosphatidic acid: choline; Phosphatidylcholine: serine; Phosphatidylserine: none (–H)',
      'Phosphatidic acid: none (–H); Phosphatidylserine: serine; Phosphatidylcholine: choline',
      'Phosphatidic acid: glycerol; Phosphatidylserine: ethanolamine; Phosphatidylcholine: inositol',
      'Phosphatidic acid: sphingosine; Phosphatidylserine: serine; Phosphatidylcholine: ceramide',
    ],
    correctIndex: 1,
    explanation:
      'Phosphatidic acid has an unesterified phosphate head group (–H); esterifying serine to the phosphate produces phosphatidylserine, and esterifying choline produces phosphatidylcholine (lecithin).',
    relatedDeckId: 'lipid-classes',
  },
  {
    id: 'q22',
    section: 'Lipids',
    topic: 'Waxes & Eicosanoids',
    question:
      'Which pair of lipid classes is correctly matched with its defining structural hallmark?',
    choices: [
      'Waxes: monoesters of a long-chain fatty acid and a long-chain fatty alcohol; Eicosanoids: 20-carbon signaling derivatives of polyunsaturated fatty acids such as arachidonic acid.',
      'Waxes: four fused hydrocarbon rings; Steroids: glycerol esterified to three saturated fatty acids.',
      'Eicosanoids: ceramide bound to sialic acid–containing oligosaccharides; Waxes: phosphate esters of choline.',
      'Steroids: saponifiable triesters of glycerol; Glycerolipids: non-saponifiable polycyclic alcohols.',
    ],
    correctIndex: 0,
    explanation:
      'Waxes are hydrophobic monoesters of long-chain fatty acids with long-chain fatty alcohols. Eicosanoids (prostaglandins, thromboxanes, leukotrienes) are 20-carbon paracrine signaling lipids derived from polyunsaturated fatty acids such as arachidonic acid (20:4 Δ5,8,11,14).',
    relatedDeckId: 'lipid-classes',
  },
  {
    id: 'q23',
    section: 'Lipids',
    topic: 'Extraction Solvent Polarity',
    question:
      'When extracting lipids from a biological tissue (such as egg yolk or brain homogenate), why do nonpolar solvents like hexane efficiently extract triacylglycerols and cholesteryl esters, whereas a more polar solvent mixture (such as chloroform:methanol) is required to extract membrane phospholipids?',
    choices: [
      'Phospholipids are covalently bonded to DNA and require methanol to break phosphodiester bonds.',
      'Polar solvents disrupt hydrogen bonds and electrostatic interactions between amphipathic membrane lipids and surrounding proteins/water, solubilizing lipids that have strongly polar or charged head groups.',
      'Hexane reacts chemically with phosphate groups and destroys phospholipids on contact.',
      'Triacylglycerols are ionic salts that dissolve only in strictly nonpolar solvents.',
    ],
    correctIndex: 1,
    explanation:
      'Membrane phospholipids are amphipathic and interact with proteins and water via hydrogen bonds and electrostatic forces. Polar organic solvents like methanol disrupt those polar interactions so chloroform can solubilize the lipids; nonpolar hexane cannot break those interactions or solvate charged head groups effectively.',
    relatedDeckId: 'lipid-tlc',
  },
  {
    id: 'q24',
    section: 'Lipids',
    topic: 'Role of Acetone in Lipid Extraction',
    question:
      'In a multi-step lipid extraction protocol from egg yolk or tissue, what is a key function of treating the sample with acetone?',
    choices: [
      'Acetone selectively hydrolyzes amide bonds in sphingolipids to release free glycerol.',
      'Acetone helps disrupt lipoprotein complexes and dehydrate/precipitate protein material (and can also separate acetone-insoluble phospholipids from acetone-soluble neutral lipids/cholesterol).',
      'Acetone converts saturated fatty acids into polyunsaturated aldehydes.',
      'Acetone neutralizes silica gel so that TLC plates become reverse-phase.',
    ],
    correctIndex: 1,
    explanation:
      'Acetone dehydrates and denatures/precipitates protein material and disrupts lipoprotein complexes so bound lipids can be extracted; in fractionation workflows, it can also precipitate polar phospholipids like lecithin while keeping neutral lipids and cholesterol soluble.',
    relatedDeckId: 'lipid-tlc',
  },
  {
    id: 'q25',
    section: 'Lipids',
    topic: 'Normal-Phase TLC Migration Order',
    question:
      'A mixture containing cholesteryl oleate (a cholesteryl ester), triolein (a triacylglycerol), free cholesterol, and phosphatidylcholine is spotted onto a normal-phase silica gel TLC plate and developed in a relatively nonpolar mobile phase (hexane : diethyl ether : acetic acid, 80:20:1). What is the expected migration order from highest Rf (closest to solvent front) to lowest Rf (closest to origin)?',
    choices: [
      'Phosphatidylcholine > Free cholesterol > Triolein > Cholesteryl oleate',
      'Cholesteryl oleate > Triolein > Free cholesterol > Phosphatidylcholine',
      'Free cholesterol > Cholesteryl oleate > Phosphatidylcholine > Triolein',
      'Triolein > Phosphatidylcholine > Cholesteryl oleate > Free cholesterol',
    ],
    correctIndex: 1,
    explanation:
      'Normal-phase silica gel is polar, so the least polar compounds interact weakest with silica and travel farthest (highest Rf): Cholesteryl oleate (no free –OH, very nonpolar) > Triolein (three ester carbonyls, nonpolar) > Free cholesterol (one polar –OH H-bonds with silica) > Phosphatidylcholine (charged zwitterionic head group binds tightly near the origin, lowest Rf).',
    relatedDeckId: 'lipid-tlc',
  },
  {
    id: 'q26',
    section: 'Lipids',
    topic: 'Two-Dimensional (2D) TLC',
    question:
      'After developing a complex membrane lipid extract by 1D normal-phase TLC, two phospholipids co-migrate as a single overlapping spot. How does two-dimensional (2D) TLC address this problem?',
    choices: [
      'The plate is developed twice in the exact same direction using the exact same solvent to double the plate length.',
      'After drying, the plate is rotated 90° and developed in a second direction using a different solvent system (with different polarity or selectivity), resolving overlapping components and verifying spot purity.',
      'The silica stationary phase is scraped off and replaced with nonpolar C18 beads between runs.',
      'The lipids are heated with potassium bisulfate on the plate so they volatilize at different rates.',
    ],
    correctIndex: 1,
    explanation:
      'In 2D-TLC, the plate is developed along a first axis in Solvent System 1, dried, rotated 90°, and developed along a second axis in a different solvent system (altering polarity, pH, or H-bonding selectivity). Co-migrating compounds separate off the diagonal, also verifying spot purity.',
    relatedDeckId: 'lipid-tlc',
  },
  {
    id: 'q27',
    section: 'Lipids',
    topic: 'Acrolein Test Specificity',
    question:
      'Which lipid will give a negative result in the acrolein test (heating with solid KHSO₄) despite containing a long-chain fatty acid?',
    choices: [
      'Tripalmitin (triacylglycerol)',
      'Phosphatidylcholine (glycerophospholipid)',
      'Phosphatidylserine (glycerophospholipid)',
      'Galactocerebroside (glycosphingolipid)',
    ],
    correctIndex: 3,
    explanation:
      'The acrolein test specifically detects glycerol (dehydrated by hot KHSO₄ to pungent propenal/acrolein). Tripalmitin, phosphatidylcholine, and phosphatidylserine all contain a glycerol backbone (+). Galactocerebroside has a sphingosine backbone (no glycerol), so it tests negative.',
    relatedDeckId: 'lipid-tests',
  },
  {
    id: 'q28',
    section: 'Lipids',
    topic: 'Hydroxamic Acid Test & Multi-Test Logic',
    question:
      'A purified lipid yields a deep burgundy/magenta color in the hydroxamic acid test (NH₂OH/OH⁻ followed by acidic FeCl₃), but gives a negative acrolein test and a negative phosphate test. Which compound is the most consistent identity?',
    choices: [
      'Beeswax (a long-chain fatty acid–fatty alcohol monoester)',
      'Free oleic acid',
      'Free cholesterol',
      'Phosphatidic acid',
    ],
    correctIndex: 0,
    explanation:
      'A positive hydroxamic acid test requires an ester bond. Negative acrolein rules out glycerol esters (triacylglycerols, glycerophospholipids); negative phosphate rules out phospholipids; free oleic acid and free cholesterol lack ester bonds. Beeswax is a non-glycerol fatty acid–fatty alcohol ester (+ hydroxamic acid, − acrolein, − phosphate).',
    relatedDeckId: 'lipid-tests',
  },
  {
    id: 'q29',
    section: 'Lipids',
    topic: "Kraut's Reagent (Choline Detection)",
    question:
      "What specific structural feature is detected by Kraut's reagent (potassium bismuth iodide) when analyzing a phospholipid extract?",
    choices: [
      'Any ester bond between glycerol and a fatty acid',
      'The steroid ring system of cholesterol',
      'The quaternary ammonium choline head group found in lipids such as phosphatidylcholine (lecithin) and sphingomyelin',
      'Conjugated carbon–carbon double bonds in polyunsaturated fatty acids',
    ],
    correctIndex: 2,
    explanation:
      "Kraut's reagent (potassium bismuth iodide) precipitates quaternary ammonium bases—specifically the choline head group of choline-containing phospholipids (phosphatidylcholine/lecithin and sphingomyelin).",
    relatedDeckId: 'lipid-tests',
  },
  {
    id: 'q30',
    section: 'Lipids',
    topic: 'Liebermann-Burchard Sterol Test',
    question:
      'A lipid sample dissolved in anhydrous chloroform is treated with acetic anhydride followed by concentrated H₂SO₄ (the Liebermann-Burchard test). The solution transitions from reddish-pink to blue-violet to deep emerald green. What does this reaction detect?',
    choices: [
      'Glycerol dehydration to an unsaturated aldehyde',
      'Phosphate release forming a phosphomolybdate complex',
      'The unsaturated sterol/cholesterol ring nucleus undergoing dehydration and oxidation/sulfonation',
      'Hydrolysis of ester bonds to ferric hydroxamate complexes',
    ],
    correctIndex: 2,
    explanation:
      'The Liebermann-Burchard test detects unsaturated sterols (cholesterol) via acid-catalyzed dehydration and sulfonation/oxidation of the fused steroid nucleus, yielding a characteristic red → blue → emerald green color sequence.',
    relatedDeckId: 'lipid-tests',
  },
];

export const LAB_CASE_STUDIES: LabCaseStudy[] = [
  {
    id: 'case-carbohydrates',
    title: 'Case Study 1: Six Carbohydrate Unknowns (A–F)',
    subtitle: 'Qualitative Reagent Panel & Kinetic/Hydrolysis Differentiation',
    description:
      'A biochemistry student is given six aqueous carbohydrate solutions (A–F) known to be D-Fructose, D-Galactose, D-Ribose, Lactose, Sucrose, and Starch (amylose-rich). Use the diagnostic test table below to assign the correct identity to each unknown.',
    columns: [
      'Unknown A',
      'Unknown B',
      'Unknown C',
      'Unknown D',
      'Unknown E',
      'Unknown F',
    ],
    rows: [
      {
        test: "Molisch's",
        values: [
          'Violet ring (+)',
          'Violet ring (+)',
          'Violet ring (+)',
          'Violet ring (+)',
          'Violet ring (+)',
          'Violet ring (+)',
        ],
      },
      {
        test: "Benedict's",
        values: [
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Clear blue (−)',
          'Clear blue (−)',
        ],
      },
      {
        test: "Benedict's (post-HCl hydrolysis)",
        values: [
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
        ],
      },
      {
        test: "Barfoed's (at 2 min)",
        values: [
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Brick-red ppt (+)',
          'Clear blue (−)*',
          'Clear blue (−)',
          'Clear blue (−)',
        ],
      },
      {
        test: "Seliwanoff's (at 1–2 min)",
        values: [
          'Cherry-red (+)',
          'Colorless (−)',
          'Colorless (−)',
          'Colorless (−)',
          'Cherry-red (+)',
          'Colorless (−)',
        ],
      },
      {
        test: "Bial's",
        values: [
          'Yellow-brown (−)',
          'Yellow-brown (−)',
          'Blue-green (+)',
          'Yellow-brown (−)',
          'Yellow-brown (−)',
          'Yellow-brown (−)',
        ],
      },
      {
        test: 'Iodine (I₂/KI)',
        values: [
          'Amber (−)',
          'Amber (−)',
          'Amber (−)',
          'Amber (−)',
          'Amber (−)',
          'Intense blue-black (+)',
        ],
      },
      {
        test: 'Mucic acid (HNO₃)',
        values: [
          'Clear (−)',
          'White crystals (+)',
          'Clear (−)',
          'White crystals (+)',
          'Clear (−)',
          'Clear (−)',
        ],
      },
    ],
    options: [
      'D-Fructose',
      'D-Galactose',
      'D-Ribose',
      'Lactose',
      'Sucrose',
      'Starch (amylose-rich)',
    ],
    answers: {
      'Unknown A': 'D-Fructose',
      'Unknown B': 'D-Galactose',
      'Unknown C': 'D-Ribose',
      'Unknown D': 'Lactose',
      'Unknown E': 'Sucrose',
      'Unknown F': 'Starch (amylose-rich)',
    },
    explanations: {
      'Unknown A':
        "D-Fructose: Reducing (Benedict's +, via alkaline enediol rearrangement), rapid Barfoed's + at 2 min (monosaccharide), rapid Seliwanoff's cherry-red (ketose), Bial's − (hexose), Mucic acid −.",
      'Unknown B':
        "D-Galactose: Reducing (Benedict's +), rapid Barfoed's + at 2 min (monosaccharide, separating it from Lactose), Seliwanoff's − (aldose), Bial's − (hexose), and Mucic acid + (oxidizes to insoluble meso-galactaric acid crystals).",
      'Unknown C':
        "D-Ribose: Reducing monosaccharide (Benedict's +, rapid Barfoed's +) and the only sample yielding a blue-green Bial's complex (pentose dehydrating to furfural + orcinol/Fe³⁺).",
      'Unknown D':
        "Lactose: Reducing disaccharide (Benedict's +, slow Barfoed's reacting only after 12 min boiling). Hot conc. HNO₃ acid-hydrolyzes lactose into D-galactose + D-glucose and oxidizes galactose to white mucic acid crystals (+).",
      'Unknown E':
        "Sucrose: Non-reducing in alkaline Benedict's (−) because its α1↔2β bond locks both anomeric carbons, but turns Benedict's + after HCl hydrolysis. In Seliwanoff's test, hot conc. HCl hydrolyzes sucrose and rapidly dehydrates liberated D-fructose to cherry-red (+).",
      'Unknown F':
        "Starch (amylose-rich): Non-reducing polysaccharide (Benedict's − unhydrolyzed, + after HCl hydrolysis) whose left-handed amylose helices trap polyiodide (I₃⁻/I₅⁻) chains to form an intense blue-black charge-transfer complex.",
    },
    note: "*Note: Unknown D eventually formed a faint red precipitate in Barfoed's reagent only after 12 minutes of boiling.",
  },
  {
    id: 'case-lipids',
    title: 'Case Study 2: Four Lipid Fractions (W–Z)',
    subtitle: 'Functional-Group Assays, Backbone Chemistry & TLC Integration',
    description:
      'A student extracts lipids from biological tissue using acetone-assisted processing and chloroform:methanol partitioning, isolating four purified fractions (W, X, Y, and Z). Identify each lipid fraction from the six qualitative assay results.',
    columns: ['Fraction W', 'Fraction X', 'Fraction Y', 'Fraction Z'],
    rows: [
      {
        test: 'Acrolein (KHSO₄, heat)',
        values: ['Pungent odor (+)', 'No odor (−)', 'Pungent odor (+)', 'No odor (−)'],
      },
      {
        test: 'Hydroxamic acid',
        values: ['Burgundy-red (+)', 'Yellow (−)', 'Burgundy-red (+)', 'Yellow (−)'],
      },
      {
        test: "Kraut's reagent",
        values: [
          'Negative (−)',
          'Negative (−)',
          'Orange-red ppt (+)',
          'Orange-red ppt (+)',
        ],
      },
      {
        test: 'Phosphate (acid digest + molybdate)',
        values: ['Negative (−)', 'Negative (−)', 'Yellow ppt (+)', 'Yellow ppt (+)'],
      },
      {
        test: 'Liebermann-Burchard',
        values: [
          'Negative (−)',
          'Red → blue → green (+)',
          'Negative (−)',
          'Negative (−)',
        ],
      },
      {
        test: 'Br₂ in CCl₄',
        values: [
          'Rapid decolorization (+)',
          'Slight decolorization (+)',
          'Decolorization (+)',
          'Decolorization (+)',
        ],
      },
    ],
    options: [
      'Unsaturated Triacylglycerol',
      'Free Cholesterol',
      'Phosphatidylcholine (Lecithin)',
      'Sphingomyelin',
    ],
    answers: {
      'Fraction W': 'Unsaturated Triacylglycerol',
      'Fraction X': 'Free Cholesterol',
      'Fraction Y': 'Phosphatidylcholine (Lecithin)',
      'Fraction Z': 'Sphingomyelin',
    },
    explanations: {
      'Fraction W':
        "Unsaturated Triacylglycerol (e.g., triolein): Acrolein + (glycerol backbone), Hydroxamic acid + (three fatty acyl esters), Phosphate −, Kraut's −, Liebermann-Burchard −, Br₂ + (unsaturated acyl chains). Migrates farthest (highest Rf) on normal-phase silica TLC.",
      'Fraction X':
        'Free Cholesterol: Liebermann-Burchard + (red → blue → emerald green steroid ring), Br₂ slight + (single C-5=C-6 double bond), Acrolein −, Phosphate −, and Hydroxamic acid − (unesterified free –OH, unlike cholesteryl esters).',
      'Fraction Y':
        "Phosphatidylcholine (Lecithin): Glycerophospholipid testing Kraut's + (choline) and Phosphate +, plus Acrolein + (glycerol backbone) and Hydroxamic acid + (2 ester bonds). Co-migrates near the TLC origin with Fraction Z in nonpolar solvent.",
      'Fraction Z':
        "Sphingomyelin: Sphingophospholipid with a phosphocholine head group (Kraut's +, Phosphate +) and double bond (Br₂ +), but Acrolein − (sphingosine backbone, no glycerol) and Hydroxamic acid − (fatty acid linked via amide bond, not ester).",
    },
    note: 'TLC check: In hexane : diethyl ether : acetic acid (80:20:1), Fraction W has the highest Rf, Fraction X is intermediate, and Fractions Y & Z overlap near the origin—requiring 2D-TLC (90° rotation + second solvent system) to resolve.',
  },
];
