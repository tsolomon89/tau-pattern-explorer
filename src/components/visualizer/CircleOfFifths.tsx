import {  useRef, useEffect  } from 'react';
import * as d3 from 'd3';
import { CIRCLE_ORDER, PARENT_COLOR, CHILD_COLORS } from '../../constants/tau';
import { simpleNote } from '../../utils/tau-math';
import type { NoteEvent } from '../../types';

interface CircleOfFifthsProps {
  actives: NoteEvent[];
  history: NoteEvent[];
  childCount: number;
}

function getVoiceIndex(voiceId: string): number {
  return voiceId === 'parent' ? -1 : parseInt(voiceId.split('-')[1]);
}

function getVoiceColor(voiceId: string): string {
  if (voiceId === 'parent') return PARENT_COLOR;
  return CHILD_COLORS[getVoiceIndex(voiceId) % CHILD_COLORS.length];
}

export function CircleOfFifths({ actives, history, childCount }: CircleOfFifthsProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const w = 600, h = 600, cx = w / 2, cy = h / 2;
    const outer = Math.min(w, h) / 2 - 40;
    const ringSpace = 40;

    const getAngle = (noteName: string) => {
      const idx = CIRCLE_ORDER.indexOf(simpleNote(noteName) as typeof CIRCLE_ORDER[number]);
      return idx === -1 ? 0 : (idx * 30) * Math.PI / 180;
    };

    const getPos = (ang: number, r: number) => ({
      x: cx + r * Math.cos(ang - Math.PI / 2),
      y: cy + r * Math.sin(ang - Math.PI / 2),
    });

    const getRing = (voiceId: string) =>
      voiceId === 'parent' ? outer : outer - ((getVoiceIndex(voiceId) + 1) * ringSpace);

    const svg = d3.select(svgRef.current)
      .attr('width', w).attr('height', h)
      .attr('viewBox', `0 0 ${w} ${h}`)
      .style('max-width', '100%');

    svg.selectAll('*').remove();

    const STROKE_INK = '#0B0B0B';
    const STROKE_SOFT = 'rgba(11, 11, 11, 0.35)';
    const TEXT_INK = '#0B0B0B';

    // Paper background
    svg.append('rect').attr('x', 0).attr('y', 0).attr('width', w).attr('height', h)
      .attr('fill', '#F4EFE4');

    // Outer circle — heavy ink
    svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', outer)
      .attr('fill', 'none').attr('stroke', STROKE_INK).attr('stroke-width', 3);

    // Child rings
    for (let i = 0; i < childCount; i++) {
      svg.append('circle').attr('cx', cx).attr('cy', cy)
        .attr('r', outer - ((i + 1) * ringSpace))
        .attr('fill', 'none').attr('stroke', STROKE_INK)
        .attr('stroke-width', 1.25).attr('stroke-opacity', 0.7);
    }

    // Note labels and guide lines
    CIRCLE_ORDER.forEach((note, i) => {
      const ang = (i * 30) * Math.PI / 180;
      const tPos = getPos(ang, outer + 22);
      const lStart = getPos(ang, outer - childCount * ringSpace - 20);
      const lEnd = getPos(ang, outer + 5);

      svg.append('line')
        .attr('x1', lStart.x).attr('y1', lStart.y)
        .attr('x2', lEnd.x).attr('y2', lEnd.y)
        .attr('stroke', STROKE_SOFT).attr('stroke-width', 1);

      svg.append('text')
        .attr('x', tPos.x).attr('y', tPos.y)
        .attr('font-size', '13px').attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle').attr('fill', TEXT_INK)
        .attr('font-family', "'Archivo Black', system-ui, sans-serif")
        .attr('letter-spacing', '0.08em')
        .text(note);
    });

    // Active note dots — Bauhaus hard-edged squares with ink border
    actives.forEach((nData) => {
      const ring = getRing(nData.voiceId);
      const color = getVoiceColor(nData.voiceId);
      const ang = getAngle(nData.note);
      const pos = getPos(ang, ring);

      svg.append('rect')
        .attr('x', pos.x - 9).attr('y', pos.y - 9)
        .attr('width', 18).attr('height', 18)
        .attr('fill', color)
        .attr('stroke', STROKE_INK).attr('stroke-width', 2);

      svg.append('text').attr('x', pos.x).attr('y', pos.y + 26)
        .attr('font-size', '11px').attr('text-anchor', 'middle')
        .attr('fill', TEXT_INK)
        .attr('font-family', "'JetBrains Mono', monospace")
        .text(nData.note);
    });

    // Harmony connections
    const recent = history.filter(n => Date.now() - n.time < 1000 && actives.some(a => a.voiceId === n.voiceId));
    for (let i = 0; i < recent.length; i++) {
      for (let j = i + 1; j < recent.length; j++) {
        if (recent[i].voiceId === recent[j].voiceId) continue;
        const n1 = recent[i], n2 = recent[j];
        const p1 = getPos(getAngle(n1.note), getRing(n1.voiceId));
        const p2 = getPos(getAngle(n2.note), getRing(n2.voiceId));
        const gradId = `grad-${n1.id}-${n2.id}`;
        const grad = svg.append('defs').append('linearGradient')
          .attr('id', gradId).attr('x1', '0%').attr('y1', '0%').attr('x2', '100%').attr('y2', '0%');
        grad.append('stop').attr('offset', '0%').attr('stop-color', getVoiceColor(n1.voiceId));
        grad.append('stop').attr('offset', '100%').attr('stop-color', getVoiceColor(n2.voiceId));
        svg.append('line')
          .attr('x1', p1.x).attr('y1', p1.y).attr('x2', p2.x).attr('y2', p2.y)
          .attr('stroke', `url(#${gradId})`).attr('stroke-width', 2).attr('stroke-opacity', 0.5);
      }
    }
  }, [actives, history, childCount]);

  return <svg ref={svgRef} />;
}
