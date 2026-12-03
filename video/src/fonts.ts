import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import ranges from './data/ranges.json';

// Fonts are bundled locally in public/fonts (Google Fonts, OFL) so renders never depend on the network.
const faces: [family: string, file: string, weights: string[]][] = [
	['Amiri', 'Amiri', ['400', '700']],
	['Amiri Quran', 'AmiriQuran', ['400']],
	['Noto Kufi Arabic', 'NotoKufiArabic', ['300', '400', '600', '700']],
	['Noto Naskh Arabic', 'NotoNaskhArabic', ['400', '600', '700']],
];
for (const [family, file, weights] of faces) {
	for (const weight of weights) {
		for (const subset of ['arabic', 'latin'] as const) {
			loadFont({family, url: staticFile(`fonts/${file}-${weight}-${subset}.woff2`), weight, unicodeRange: ranges[subset]});
		}
	}
}

export const AMIRI = '"Amiri", serif';
export const QURAN = '"Amiri Quran", "Amiri", serif';
export const KUFI = '"Noto Kufi Arabic", sans-serif';
export const NASKH = '"Noto Naskh Arabic", serif';
