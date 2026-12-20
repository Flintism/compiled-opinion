import coddy from '../../data/coddy.json';
import { formatDate } from '../../lib/format.ts';
import { Table } from './blocks';

/** Dated table of data/coddy.json facts[], each with its source link. */
export function CoddyFacts() {
  return (
    <Table caption="Coddy facts, each with its source and the date we checked it">
      <thead><tr><th scope="col">Fact</th><th scope="col">What we found</th><th scope="col">Source</th><th scope="col">Checked</th></tr></thead>
      <tbody>
        {coddy.facts.map(({ label, value, source, checkedAt }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value}</td>
            <td><a href={source} rel={source.startsWith('/') ? undefined : 'noopener'}>{source.startsWith('/') ? 'This site' : new URL(source).host + new URL(source).pathname.replace(/\/$/, '')}</a></td>
            <td>{formatDate(checkedAt)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
