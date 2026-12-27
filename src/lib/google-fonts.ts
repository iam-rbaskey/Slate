export interface FontOption {
  label: string;
  value: string;
  googleFamily?: string;
}

export const FONT_OPTIONS: FontOption[] = [
  { label: 'Arial', value: 'Arial' },
  { label: 'Calibri', value: 'Calibri, Carlito, sans-serif', googleFamily: 'Carlito:ital,wght@0,400;0,700;1,400;1,700' },
  { label: 'Cambria', value: 'Cambria, Caladea, Georgia, serif', googleFamily: 'Caladea:ital,wght@0,400;0,700;1,400' },
  { label: 'Times New Roman', value: 'Times New Roman' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Verdana', value: 'Verdana' },
  { label: 'Courier New', value: 'Courier New' },
  { label: 'Inter', value: 'Inter, sans-serif', googleFamily: 'Inter:wght@400;500;600;700' },
  { label: 'Roboto', value: 'Roboto, sans-serif', googleFamily: 'Roboto:ital,wght@0,400;0,700;1,400' },
  { label: 'Open Sans', value: '"Open Sans", sans-serif', googleFamily: 'Open+Sans:ital,wght@0,400;0,700;1,400' },
  { label: 'Lato', value: 'Lato, sans-serif', googleFamily: 'Lato:ital,wght@0,400;0,700;1,400' },
  { label: 'Montserrat', value: 'Montserrat, sans-serif', googleFamily: 'Montserrat:ital,wght@0,400;0,700;1,400' },
  { label: 'Merriweather', value: 'Merriweather, serif', googleFamily: 'Merriweather:ital,wght@0,400;0,700;1,400' },
  { label: 'Lora', value: 'Lora, serif', googleFamily: 'Lora:ital,wght@0,400;0,700;1,400' },
  { label: 'Playfair Display', value: '"Playfair Display", serif', googleFamily: 'Playfair+Display:ital,wght@0,400;0,700;1,400' },
  { label: 'PT Serif', value: '"PT Serif", serif', googleFamily: 'PT+Serif:ital,wght@0,400;0,700;1,400' },
  { label: 'Source Sans 3', value: '"Source Sans 3", sans-serif', googleFamily: 'Source+Sans+3:ital,wght@0,400;0,700;1,400' },
  { label: 'IBM Plex Sans', value: '"IBM Plex Sans", sans-serif', googleFamily: 'IBM+Plex+Sans:ital,wght@0,400;0,700;1,400' },
  { label: 'Nunito', value: 'Nunito, sans-serif', googleFamily: 'Nunito:ital,wght@0,400;0,700;1,400' },
  { label: 'Raleway', value: 'Raleway, sans-serif', googleFamily: 'Raleway:ital,wght@0,400;0,700;1,400' },
  { label: 'Oswald', value: 'Oswald, sans-serif', googleFamily: 'Oswald:wght@400;600;700' },
  { label: 'Fira Code', value: '"Fira Code", monospace', googleFamily: 'Fira+Code:wght@400;600' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace', googleFamily: 'JetBrains+Mono:ital,wght@0,400;0,700;1,400' },
  { label: 'Comic Neue', value: '"Comic Neue", cursive', googleFamily: 'Comic+Neue:ital,wght@0,400;0,700;1,400' },
];

const loadedFonts = new Set<string>();

export function ensureGoogleFontLoaded(fontValue: string): void {
  if (typeof document === 'undefined') return;
  const option = FONT_OPTIONS.find((f) => f.value === fontValue || f.label === fontValue);
  if (!option?.googleFamily || loadedFonts.has(option.googleFamily)) return;

  loadedFonts.add(option.googleFamily);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${option.googleFamily}&display=swap`;
  document.head.appendChild(link);
}

export function getFontDisplayLabel(fontValue?: string): string {
  if (!fontValue) return 'Arial';
  const match = FONT_OPTIONS.find((f) => f.value === fontValue || fontValue.startsWith(f.label) || fontValue.startsWith(`"${f.label}"`));
  return match?.label ?? fontValue.replace(/["']/g, '').split(',')[0].trim();
}
