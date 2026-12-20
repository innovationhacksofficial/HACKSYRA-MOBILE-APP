import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { safeExternalHref } from "@shared/lib/security";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

/**
 * Ultra-lightweight zero-dependency Markdown renderer for HACKSYRA mobile.
 * Supports headings (h1-h3), bold, italic, inline code, links (sanitized),
 * bullet/ordered lists, blockquotes, and fenced code blocks.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const href = safeExternalHref(m[2], { allowMailto: true });
        nodes.push(
          <Text
            key={`${keyPrefix}-l-${idx++}`}
            style={styles.link}
            onPress={() => {
              if (href) Linking.openURL(href).catch(() => {});
            }}
          >
            {m[1]}
          </Text>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("**")) {
      nodes.push(
        <Text key={`${keyPrefix}-b-${idx++}`} style={styles.bold}>
          {token.slice(2, -2)}
        </Text>
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <Text key={`${keyPrefix}-c-${idx++}`} style={styles.inlineCode}>
          {token.slice(1, -1)}
        </Text>
      );
    } else if (token.startsWith("*")) {
      nodes.push(
        <Text key={`${keyPrefix}-i-${idx++}`} style={styles.italic}>
          {token.slice(1, -1)}
        </Text>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function Markdown({ content, compact = false }: { content?: string | null; compact?: boolean }) {
  if (!content || !content.trim()) return null;

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push(
        <View key={`code-${i}`} style={styles.codeBlock}>
          <Text style={styles.codeText}>{codeLines.join("\n")}</Text>
        </View>
      );
      i++;
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    // Headings
    if (line.startsWith("### ")) {
      blocks.push(
        <Text key={`h3-${i}`} style={styles.h3}>
          {renderInline(line.slice(4), `h3-${i}`)}
        </Text>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <Text key={`h2-${i}`} style={styles.h2}>
          {renderInline(line.slice(3), `h2-${i}`)}
        </Text>
      );
      i++;
      continue;
    }
    if (line.startsWith("# ")) {
      blocks.push(
        <Text key={`h1-${i}`} style={styles.h1}>
          {renderInline(line.slice(2), `h1-${i}`)}
        </Text>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      blocks.push(
        <View key={`bq-${i}`} style={styles.blockquote}>
          <Text style={styles.blockquoteText}>{renderInline(line.slice(2), `bq-${i}`)}</Text>
        </View>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(<View key={`hr-${i}`} style={styles.hr} />);
      i++;
      continue;
    }

    // Bullet / ordered list
    const bulletMatch = line.match(/^\s*([-*+]|\d+\.)\s+(.*)$/);
    if (bulletMatch) {
      const marker = /^\d+\./.test(bulletMatch[1]) ? bulletMatch[1] : "•";
      blocks.push(
        <View key={`li-${i}`} style={styles.listRow}>
          <Text style={styles.listMarker}>{marker}</Text>
          <Text style={[styles.body, compact && styles.bodyCompact, { flex: 1 }]}>
            {renderInline(bulletMatch[2], `li-${i}`)}
          </Text>
        </View>
      );
      i++;
      continue;
    }

    // Paragraph
    blocks.push(
      <Text key={`p-${i}`} style={[styles.body, compact && styles.bodyCompact]}>
        {renderInline(line, `p-${i}`)}
      </Text>
    );
    i++;
  }

  return <View style={styles.container}>{blocks}</View>;
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  body: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.slate700,
  },
  bodyCompact: {
    fontSize: 13,
    lineHeight: 20,
  },
  h1: {
    fontFamily: FONTS.display,
    fontSize: 20,
    lineHeight: 26,
    color: COLORS.heading,
    marginTop: 6,
  },
  h2: {
    fontFamily: FONTS.display,
    fontSize: 17,
    lineHeight: 23,
    color: COLORS.heading,
    marginTop: 6,
  },
  h3: {
    fontFamily: FONTS.displaySemi,
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.heading,
    marginTop: 4,
  },
  bold: { fontFamily: FONTS.bodyBold, color: COLORS.text },
  italic: { fontStyle: "italic" },
  link: { fontFamily: FONTS.bodySemi, color: COLORS.brand, textDecorationLine: "underline" },
  inlineCode: {
    fontFamily: FONTS.mono,
    fontSize: 12.5,
    color: COLORS.brandHover,
    backgroundColor: COLORS.surface3,
  },
  codeBlock: {
    backgroundColor: COLORS.slate900,
    borderRadius: RADIUS.md,
    padding: 12,
    marginVertical: 4,
  },
  codeText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    lineHeight: 18,
    color: "#F1F5F9",
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.brand,
    backgroundColor: "rgba(238,244,255,0.65)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopRightRadius: RADIUS.md,
    borderBottomRightRadius: RADIUS.md,
  },
  blockquoteText: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    fontStyle: "italic",
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingLeft: 4,
  },
  listMarker: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.brand,
    minWidth: 14,
  },
  hr: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 6,
  },
});
