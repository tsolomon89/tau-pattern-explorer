import { Pagination } from '../ui/Pagination';
import { valToFreq, freqToNote } from '../../utils/tau-math';
import type { Block, VoiceParams, PaginationState } from '../../types';

interface SequenceTableProps {
  sequence: Block[];
  currentIndex?: number;
  params: VoiceParams;
  pagination: PaginationState;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (count: number) => void;
}

const HEADERS = ['Block', 'Value', 'Length', 'Start', 'End', 'Sum', 'Start mod 9', 'End mod 9', 'Frequency', 'Note'];

export function SequenceTable({
  sequence,
  currentIndex,
  params,
  pagination,
  onPageChange,
  onItemsPerPageChange,
}: SequenceTableProps) {
  const start = (pagination.currentPage - 1) * pagination.itemsPerPage;
  const page = sequence.slice(start, start + pagination.itemsPerPage);
  const totalPages = Math.ceil(sequence.length / pagination.itemsPerPage);

  return (
    <div id="sequence-table">
      <div className="sequence-table__head">
        <h2 className="card__title">Parent voice · block sequence</h2>
        {currentIndex !== undefined && (
          <span className="playing-indicator">▶ Block {currentIndex + 1}</span>
        )}
      </div>
      <table>
        <thead>
          <tr>
            {HEADERS.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {page.map((block, i) => {
            const freq = valToFreq(block.value, params.y, params.baseFrequency);
            const ri = start + i;
            const isPlaying = ri === currentIndex;
            const cells = [
              block.id,
              block.value,
              block.length,
              block.start,
              block.end,
              block.sum,
              block.startMod9,
              block.endMod9,
              `${freq.toFixed(2)} Hz`,
              freqToNote(freq),
            ];
            return (
              <tr key={ri} className={isPlaying ? 'is-playing' : ''}>
                {cells.map((d, j) => (
                  <td key={j} className={j === 1 || j === 8 || j === 9 ? '' : 'cell-dim'}>
                    {d}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination
        currentPage={pagination.currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        itemsPerPage={pagination.itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />
    </div>
  );
}
