import type { ReactNode } from 'react';
import { StyleSheet, Text, TextStyle } from 'react-native';
import { palette, useThemedStyles } from '@/components/app-ui';

function renderInline(text: string, styles: ReturnType<typeof useThemedStyles<typeof baseStyles>>) {
  return text.split(/(\*\*.+?\*\*|~~.+?~~|`.+?`|<u>.+?<\/u>|\*.+?\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <Text key={index} style={styles.bold}>{part.slice(2, -2)}</Text>;
    }
    if (part.startsWith('~~') && part.endsWith('~~')) {
      return <Text key={index} style={styles.strikethrough}>{part.slice(2, -2)}</Text>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <Text key={index} style={styles.code}>{part.slice(1, -1)}</Text>;
    }
    if (part.startsWith('<u>') && part.endsWith('</u>')) {
      return <Text key={index} style={styles.underline}>{part.slice(3, -4)}</Text>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <Text key={index} style={styles.italic}>{part.slice(1, -1)}</Text>;
    }
    return part;
  });
}

export function RichNoteBody({
  body,
  style,
  numberOfLines,
}: {
  body: string;
  style?: TextStyle;
  numberOfLines?: number;
}) {
  const styles = useThemedStyles(baseStyles);
  const lines = body.split(/\r?\n/);
  const children: ReactNode[] = lines.map((line, index) => {
    let text = line;
    let prefix = '';
    let lineStyle = styles.paragraph;
    if (/^#{1,3}\s/.test(text)) {
      const heading = text.match(/^#{1,3}/)?.[0].length ?? 1;
      text = text.slice(heading).trimStart();
      lineStyle = heading === 1 ? styles.heading : styles.subheading;
    } else if (/^>\s?/.test(text)) {
      text = text.replace(/^>\s?/, '');
      prefix = '│ ';
      lineStyle = styles.quote;
    } else if (/^\d+\.\s/.test(text)) {
      const match = text.match(/^\d+\./)?.[0] ?? '1.';
      text = text.slice(match.length + 1);
      prefix = `${match} `;
    } else if (/^- \[[ xX]\]\s/.test(text)) {
      const checked = /^- \[[xX]\]/.test(text);
      text = text.slice(6);
      prefix = checked ? '☑ ' : '□ ';
    } else if (/^[-*]\s/.test(text)) {
      text = text.slice(2);
      prefix = '• ';
    }
    return (
      <Text key={index} style={lineStyle}>
        {prefix}{renderInline(text, styles)}{index < lines.length - 1 ? '\n' : ''}
      </Text>
    );
  });

  return <Text numberOfLines={numberOfLines} style={[styles.body, style]}>{children}</Text>;
}

const baseStyles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 12, lineHeight: 19 },
  paragraph: { color: palette.ink },
  heading: { color: palette.ink, fontSize: 19, lineHeight: 27, fontWeight: '800' },
  subheading: { color: palette.ink, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  quote: { color: palette.muted, fontStyle: 'italic' },
  bold: { fontWeight: '800' },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  strikethrough: { textDecorationLine: 'line-through' },
  code: { color: palette.green, fontFamily: 'monospace', backgroundColor: '#EAF0EA' },
});
