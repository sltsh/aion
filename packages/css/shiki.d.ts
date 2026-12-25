// TypeScript widens `type` in a JSON file to `string`, which Shiki's own types refuse.
declare const theme: {
  name: string;
  displayName: string;
  type: 'dark' | 'light';
  colors: Record<string, string>;
  tokenColors: { name: string; scope: string[]; settings: { foreground?: string; fontStyle?: string } }[];
};
export default theme;
