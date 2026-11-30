import type { GeneratedNotes } from "./types";

export function notesToMarkdown(notes: GeneratedNotes): string {
  const lines: string[] = [];

  lines.push(`# ${notes.video.title}`);
  lines.push("");
  lines.push(`- **Channel:** ${notes.video.channelName}`);
  lines.push(`- **Video URL:** ${notes.video.url}`);
  lines.push(`- **Generated:** ${new Date(notes.createdAt).toLocaleString()}`);
  lines.push(`- **Mode:** ${notes.depth} (${notes.modelUsed})`);
  lines.push("");

  lines.push("## Executive Summary");
  lines.push(notes.executiveSummary);
  lines.push("");

  lines.push("## Context & Prerequisites");
  lines.push(`- **Domain:** ${notes.context.topicDomain}`);
  lines.push(`- **Target Audience:** ${notes.context.targetAudience}`);
  lines.push(`- **Core Thesis:** ${notes.context.coreThesis}`);
  if (notes.context.prerequisites.length > 0) {
    lines.push("- **Prerequisites:**");
    for (const pre of notes.context.prerequisites) {
      lines.push(`  - ${pre}`);
    }
  }
  lines.push("");

  if (notes.context.glossary.length > 0) {
    lines.push("### Key Terms & Glossary");
    lines.push("| Term | Definition | Context in Video |");
    lines.push("| :--- | :--- | :--- |");
    for (const item of notes.context.glossary) {
      const term = item.term.replace(/\|/g, "\\|");
      const def = item.definition.replace(/\|/g, "\\|");
      const ctx = item.contextInVideo.replace(/\|/g, "\\|");
      lines.push(`| **${term}** | ${def} | ${ctx} |`);
    }
    lines.push("");
  }

  if (notes.overallDiagram) {
    lines.push(`## Big Picture: ${notes.overallDiagram.title}`);
    lines.push(notes.overallDiagram.caption);
    lines.push("");
    lines.push("```mermaid");
    lines.push(notes.overallDiagram.mermaidCode);
    lines.push("```");
    lines.push("");
  }

  lines.push("## Detailed Notes");
  lines.push("");

  for (const section of notes.sections) {
    const ytJump = `${notes.video.url}&t=${section.timestampSeconds}s`;
    lines.push(`### [${section.timestamp}](${ytJump}) — ${section.title}`);
    lines.push("");
    lines.push(`> **Summary:** ${section.summary}`);
    lines.push("");

    if (section.visualMoment) {
      const imgSrc = section.visualMoment.imageUrl || section.visualMoment.fallbackImageUrl;
      if (imgSrc) {
        lines.push(`![${section.visualMoment.caption}](${imgSrc})`);
        lines.push(
          `*Visual @ ${section.visualMoment.timestamp}: ${section.visualMoment.whatIsShown}*`
        );
        lines.push("");
      }
    }

    lines.push(section.detailedExplanation);
    lines.push("");

    if (section.keyTakeaways.length > 0) {
      lines.push("**Key Takeaways:**");
      for (const t of section.keyTakeaways) {
        lines.push(`- ${t}`);
      }
      lines.push("");
    }

    if (section.diagram) {
      lines.push(`#### Diagram: ${section.diagram.title}`);
      lines.push(section.diagram.caption);
      lines.push("");
      lines.push("```mermaid");
      lines.push(section.diagram.mermaidCode);
      lines.push("```");
      lines.push("");
    }

    if (section.chart && section.chart.data.length > 0) {
      lines.push(`#### Data Graph: ${section.chart.title}`);
      lines.push(`*${section.chart.subtitle}*`);
      lines.push("");
      const cols = [section.chart.xKey, ...section.chart.series.map((s) => s.key)];
      const headers = [
        section.chart.xAxisLabel || section.chart.xKey,
        ...section.chart.series.map((s) => s.label),
      ];
      lines.push(`| ${headers.join(" | ")} |`);
      lines.push(`| ${headers.map(() => ":---").join(" | ")} |`);
      for (const row of section.chart.data) {
        lines.push(`| ${cols.map((c) => String(row[c] ?? "")).join(" | ")} |`);
      }
      lines.push("");
    }
  }

  if (notes.actionableTakeaways.length > 0) {
    lines.push("## Actionable Takeaways");
    for (const item of notes.actionableTakeaways) {
      lines.push(`- [ ] ${item}`);
    }
    lines.push("");
  }

  if (notes.quiz.length > 0) {
    lines.push("## Active Recall Check");
    for (let i = 0; i < notes.quiz.length; i++) {
      const q = notes.quiz[i];
      lines.push(`**Q${i + 1} (${q.timestamp}):** ${q.question}`);
      lines.push(`- *Answer:* ${q.answer}`);
      lines.push("");
    }
  }

  return lines.join("\n");
}
