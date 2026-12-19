import type { Block } from '../content/types';
import { Callout, CheckList, Paragraphs, Steps } from './blocks-text';
import { Cards, DefGrid, Faq } from './blocks-data';
import { TableBlock } from './table-block';
import { CopyBlock } from './copy-block';

/** Renderizador dirigido por dados dos blocos de conteúdo do Academy. */
export function BlockRenderer({ block }: { block: Block }) {
  switch (block.type) {
    case 'paragraphs':
      return <Paragraphs items={block.items} />;
    case 'steps':
      return <Steps items={block.items} />;
    case 'callout':
      return <Callout tone={block.tone} title={block.title} text={block.text} />;
    case 'checklist':
      return <CheckList title={block.title} items={block.items} />;
    case 'defgrid':
      return <DefGrid title={block.title} items={block.items} />;
    case 'table':
      return <TableBlock caption={block.caption} columns={block.columns} rows={block.rows} />;
    case 'cards':
      return <Cards items={block.items} />;
    case 'faq':
      return <Faq items={block.items} />;
    case 'copy':
      return <CopyBlock label={block.label} text={block.text} />;
    default: {
      const exhaustive: never = block;
      return exhaustive;
    }
  }
}
