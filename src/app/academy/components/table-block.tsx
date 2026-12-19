/** Tabela simples (estados, colunas de valores). */
export function TableBlock({
  caption,
  columns,
  rows,
}: {
  caption?: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <div className="academy-card overflow-x-auto">
      <table className="w-full text-left text-sm">
        {caption ? (
          <caption className="border-b border-[var(--academy-border)] px-4 py-3 text-left font-semibold text-[var(--academy-text)]">
            {caption}
          </caption>
        ) : null}
        <thead>
          <tr className="border-b border-[var(--academy-border)]">
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-semibold text-[var(--academy-text-2)]">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-[var(--academy-border)] last:border-b-0">
              {row.map((cell, columnIndex) => (
                <td key={columnIndex} className="px-4 py-3 align-top text-[var(--academy-text-2)]">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
