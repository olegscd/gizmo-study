import type { Deck, Folder } from '../types';

export const INITIAL_FOLDERS: Folder[] = [
  {
    id: 'folder-carbs',
    name: 'Carbohydrates',
    icon: '🧪',
    color: 'indigo',
    description: 'Structure, stereochemistry, hydrolysis, qualitative tests & reaction chemistry',
  },
  {
    id: 'folder-lipids',
    name: 'Lipids',
    icon: '🫧',
    color: 'violet',
    description: 'Fatty acids, major classes, extraction & TLC, and functional group assays',
  },
  {
    id: 'folder-lab',
    name: 'Lab Unknowns & Synthesis',
    icon: '🔬',
    color: 'emerald',
    description: 'Multi-test diagnostic panels and cross-topic biochemistry integration',
  },
];

export const INITIAL_DECKS: Deck[] = [
  {
    id: 'carb-structure',
    folderId: 'folder-carbs',
    title: 'Structure & Stereochemistry',
    subtitle: 'Monosaccharides, epimers, anomers, Haworth & glycosidic bonds',
    icon: '🧬',
    color: 'indigo',
    description:
      'Master aldose/ketose classification, 2ⁿ stereoisomer counts, Fischer-to-Haworth rules, disaccharide linkages, and polysaccharide architecture.',
  },
  {
    id: 'carb-hydrolysis',
    folderId: 'folder-carbs',
    title: 'Isolation & Hydrolysis',
    subtitle: 'Potato starch extraction, acid vs. α-amylase cleavage & dextrins',
    icon: '✂️',
    color: 'cyan',
    description:
      'Compare partial vs. complete acid hydrolysis, α-amylase specificity, iodine dextrin transitions, and cold-water selective solubility isolation.',
  },
  {
    id: 'carb-tests',
    folderId: 'folder-carbs',
    title: 'Qualitative Carbohydrate Tests',
    subtitle: "Molisch's, Benedict's, Barfoed's, Seliwanoff's, Bial's & Iodine",
    icon: '🧫',
    color: 'amber',
    description:
      'Diagnose carbohydrates by functional group, ring size, monosaccharide vs. disaccharide kinetics, and helical polyiodide complexation.',
  },
  {
    id: 'carb-reactions',
    folderId: 'folder-carbs',
    title: 'Reaction Chemistry & Mechanisms',
    subtitle: 'Enediol tautomerization, chelation & sugar acid oxidations',
    icon: '⚗️',
    color: 'rose',
    description:
      'Understand Lobry de Bruyn–Alberda van Ekenstein rearrangement, citrate/tartrate Cu²⁺ chelation, and aldonic, uronic, and aldaric (mucic) acids.',
  },
  {
    id: 'lipid-fa',
    folderId: 'folder-lipids',
    title: 'Fatty Acids & Physical Properties',
    subtitle: 'Δ/ω notation, hydrogenation, iodine number & melting trends',
    icon: '〰️',
    color: 'violet',
    description:
      'Convert between Δ and ω numbering, calculate H₂ uptake and iodine numbers, and explain how chain length and cis kinks govern melting points.',
  },
  {
    id: 'lipid-classes',
    folderId: 'folder-lipids',
    title: 'Major Lipid Classes',
    subtitle: 'Triacylglycerols, glycerophospholipids, sphingolipids, sterols & waxes',
    icon: '🧱',
    color: 'indigo',
    description:
      'Distinguish glycerol vs. sphingosine backbones, ester vs. amide linkages, phosphatidic acid head groups, cerebrosides, steroids, and eicosanoids.',
  },
  {
    id: 'lipid-tlc',
    folderId: 'folder-lipids',
    title: 'Extraction & TLC Chromatography',
    subtitle: 'Chloroform:methanol, acetone deproteinization & 1D/2D normal-phase TLC',
    icon: '📊',
    color: 'teal',
    description:
      'Predict normal-phase silica Rf migration orders, optimize solvent polarity, and design 2D-TLC separations for co-migrating phospholipids.',
  },
  {
    id: 'lipid-tests',
    folderId: 'folder-lipids',
    title: 'Qualitative Lipid Assays',
    subtitle: "Acrolein, hydroxamic acid, Kraut's, molybdate, Liebermann-Burchard & Br₂",
    icon: '🧪',
    color: 'rose',
    description:
      'Identify glycerol, carboxylic esters, choline head groups, phosphate, unsaturated sterol nuclei, and C=C double bonds via chemical assays.',
  },
  {
    id: 'lab-unknowns',
    folderId: 'folder-lab',
    title: 'Lab Unknowns & Synthesis',
    subtitle: 'Diagnostic decision trees and cross-topic macromolecule puzzles',
    icon: '🎯',
    color: 'emerald',
    description:
      'Integrate carbohydrate and lipid test panels to solve multi-unknown laboratory case studies and mixed biological extracts.',
  },
];
