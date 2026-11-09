import { renderPresentation } from '@learning-material/deck';
import { DataSourceButton, DataSourceProvider } from '@learning-material/data';
import { presentation } from './slides';

// The data switch in the top bar lets a presenter swap the synthetic example for a dataset in Chap Core.
// Remove the provider and the button if every slide talks about the synthetic numbers in words.
renderPresentation(presentation, {
    wrap: deck => <DataSourceProvider>{deck}</DataSourceProvider>,
    actions: <DataSourceButton />,
});
