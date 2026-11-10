import type { DataSetWithObservations, ObservationBase } from '@chap-blocks/api';

/**
 * The one data format every presentation reads. It is a subset of Chap Core's `DataSetWithObservations`,
 * so a synthetic dataset and a dataset loaded from Chap are interchangeable: one row per
 * period × org unit × feature (`disease_cases`, `rainfall`, `mean_temperature`, ...).
 */
export type Observation = ObservationBase;

export interface OrgUnit {
    id: string;
    name: string;
}

export interface PresentationDataset {
    name: string;
    /** `month` or `week`, as Chap reports it. */
    periodType: string;
    /** The column models predict; `disease_cases` in Chap. */
    targetColumn: string;
    orgUnits: OrgUnit[];
    observations: Observation[];
    /** Where the numbers come from, shown on slides so nobody mistakes synthetic data for real data. */
    source: 'synthetic' | 'chap';
    /** Set on a dataset saved from a Chap server with `pnpm snapshot`: which server, version and dataset, and when. */
    snapshot?: { server: string; chapCoreVersion: string; datasetId: number; takenAt: string };
}

/** One observed value: a DHIS2 period id (`202401`) and its value. */
export interface MonthlyCases {
    period: string;
    value: number;
}

/** What most slides draw: one place and one feature over time. */
export interface CaseSeries {
    id: string;
    name: string;
    cases: MonthlyCases[];
}

export const featureNames = (dataset: PresentationDataset) =>
    [...new Set(dataset.observations.map(row => row.featureName).filter((name): name is string => Boolean(name)))].sort();

/** One org unit's values for one feature, in period order. Missing values are left out. */
export const seriesFromDataset = (
    dataset: PresentationDataset,
    { orgUnit = dataset.orgUnits[0]?.id, feature = dataset.targetColumn }: { orgUnit?: string; feature?: string } = {},
): CaseSeries => {
    const name = dataset.orgUnits.find(unit => unit.id === orgUnit)?.name ?? orgUnit ?? '';
    const cases = dataset.observations
        .filter(row => row.orgUnit === orgUnit && row.featureName === feature && row.value !== null)
        .map(row => ({ period: row.period, value: row.value as number }))
        .sort((a, b) => a.period.localeCompare(b.period));
    return { id: orgUnit ?? '', name, cases };
};

/** The reverse of `seriesFromDataset`: rows in Chap's observation format. */
export const observationsFromSeries = (series: CaseSeries, featureName: string): Observation[] =>
    series.cases.map(({ period, value }) => ({ period, orgUnit: series.id, featureName, value }));

/** Converts Chap's response to the presentation format. Chap knows org unit ids only, so they double as names. */
export const toPresentationDataset = (dataset: DataSetWithObservations): PresentationDataset => {
    const ids = dataset.orgUnits?.length ? dataset.orgUnits : [...new Set(dataset.observations.map(row => row.orgUnit))];
    return {
        name: dataset.name,
        periodType: dataset.periodType ?? 'month',
        targetColumn: dataset.targetColumn ?? 'disease_cases',
        orgUnits: [...ids].sort().map(id => ({ id, name: id })),
        observations: dataset.observations,
        source: 'chap',
    };
};
