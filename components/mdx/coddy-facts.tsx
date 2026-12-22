import coddy from '../../data/coddy.json';
import { formatDate } from '../../lib/format.ts';
import { Table } from './blocks';

/** "Plans compared" rather than a raw URL that breaks mid-slug. */
const sourceName = ({ host, pathname }: URL) => {
  const page = pathname.split('/').filter(Boolean).pop();
  const name = page?.replaceAll('-', ' ');
  return name ? name[0].toUpperCase() + name.slice(1) : host;
};

/** Dated table of data/coddy.json facts[], each with its source link. */
export function CoddyFacts() {
  return (
    <Table caption="Coddy facts, each with its source and the date we checked it.">
      <thead><tr><th scope="col">Fact</th><th scope="col">What we found</th><th scope="col">Source</th><th scope="col">Checked</th></tr></thead>
      <tbody>
        {coddy.facts.map(({ label, value, source, checkedAt }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value}</td>
            <td><a href={source} rel={source.startsWith('/') ? undefined : 'noopener'}>{source.startsWith('/') ? 'This site' : new URL(source).host === 'apps.apple.com' ? 'App Store listing' : sourceName(new URL(source))}</a></td>
            <td className="whitespace-nowrap">{formatDate(checkedAt)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
