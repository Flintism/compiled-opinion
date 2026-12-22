import { loader } from 'fumadocs-core/source';
import { defineDocs } from 'fumadocs-mdx/macro';
import { pageSchema } from './schema.ts';

const docs = defineDocs({ dir: 'content/pages', docs: { schema: pageSchema } });

export const source = loader({ baseUrl: '/', source: docs.toFumadocsSource() });
