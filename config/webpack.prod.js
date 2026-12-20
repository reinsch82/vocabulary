/* global require, module */
const CopyPlugin = require('copy-webpack-plugin');

const { wordim } = require('./wordim');
const { plainFlashCards } = require('./plainFlashCards');
const { toCSV } = require('./toCSV');
const { toTXT } = require('./toTXT');
const { toPDF } = require('./toPDF');
const { IndexPagePlugin } = require('./indexPage');
const { fontPatterns } = require('./pageStyle');

const units = [
  'more1-unit01',
  'more1-unit02',
  'more1-unit03',
  'more1-unit04',
  'more1-unit05',
  'more1-unit06',
  'more1-unit07',
  'more1-unit08',
  'more1-unit09',
  'more1-unit10',
  'more1-unit11',
  'more1-unit12',
  'more1-unit13',
  'more1-unit14',
  'more1-unit15',
  // MORE! 2
  'more2-unit01',
  'more2-unit02',
  'more2-unit03',
  'more2-unit04',
  'more2-unit05',
  'more2-unit06',
  'more2-unit07',
  'more2-unit08',
  'more2-unit09',
  'more2-unit10',
  'more2-unit11',
  'more2-unit12',
  'more2-unit13',
  'more2-unit14',
  'more2-unit15',
  // MORE! 3 (unit 2 is not digitised yet)
  'more3-unit01',
  'more3-unit03',
  'more3-unit04',
  'more3-unit05',
  'more3-unit06',
  'more3-unit07',
  'more3-unit08',
  'more3-unit09',
  'more3-unit10',
  'more3-unit11',
  'more3-unit12',
  'more3-unit13',
  'more3-unit14',
];

const versions = [
  {
    name: 'wordim',
    label: 'Wordim (iOS)',
    extension: 'wordim',
    transform: (content, file) => wordim(content),
  },
  {
    name: 'csv-file-example',
    label: 'Amazing Flash Cards (iOS)',
    extension: 'csv',
    transform: (content, file) => toCSV(content, true),
  },
  {
    name: 'plain-flashcards',
    label: 'Plain Flashcards (iOS)',
    extension: 'zip',
    transform: (content, file) => plainFlashCards(content, file),
  },
  {
    name: 'csv-file',
    label: 'Simple Anki (iOS)',
    extension: 'csv',
    transform: (content, file) => toCSV(content),
  },
  {
    name: 'text-file',
    label: 'Smart Repetition (iOS, Android)',
    extension: 'txt',
    transform: (content, file) => toTXT(content),
  },
  {
    name: 'pdf-worksheet',
    label: 'Worksheet (PDF)',
    extension: 'pdf',
    transform: (content, file) => toPDF(content),
  },
  {
    name: 'pdf-solutions',
    label: 'Solutions (PDF)',
    extension: 'pdf',
    transform: (content, file) => toPDF(content, true),
  },
];

const patterns = [...fontPatterns];
units.forEach((file) => {
  versions.forEach((version) => {
    patterns.push({
      from: './src/' + file + '.json',
      to: './' + version.name + '/' + file + '.' + version.extension,
      transform: (content) => version.transform(content, file)
    });
  });
});

module.exports = {
  entry: './src/index.js',
  mode: 'production',
  output: {
    clean: true,
  },
  plugins: [
    new CopyPlugin({ patterns }),
    new IndexPagePlugin({ units, versions }),
  ],
};
