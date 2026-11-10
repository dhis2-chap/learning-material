import { describe, expect, it } from 'vitest';
import {
    DEFAULT_REGRESSION_CHOICES,
    EXAMPLES,
    STAGES,
    regressionConfigurationName,
    regressionConfiguredModel,
    stageFills,
} from '../stages';

describe('regression configured model', () => {
    it('keeps the package name for the default choices, as chap-core does', () => {
        expect(regressionConfigurationName(DEFAULT_REGRESSION_CHOICES)).toBe('default');
        expect(regressionConfiguredModel(DEFAULT_REGRESSION_CHOICES).name).toBe('ewars_template');
    });

    it('names other choices after what was chosen', () => {
        expect(regressionConfiguredModel({ covariates: ['rainfall'], penalty: 'lasso' }).name).toBe('ewars_template:rain_only');
        expect(regressionConfiguredModel({ covariates: ['rainfall'], penalty: 'ridge' }).name).toBe('ewars_template:rain_only_ridge');
        expect(regressionConfiguredModel({ covariates: [], penalty: 'lasso' }).name).toBe('ewars_template:no_climate');
        expect(regressionConfiguredModel({ covariates: ['relative_humidity', 'rainfall', 'mean_temperature'], penalty: 'lasso' }).name).toBe(
            'ewars_template:rain_temp_humidity',
        );
    });

    it('stores the choices the way chap-core does', () => {
        const stored = regressionConfiguredModel({ covariates: ['mean_temperature', 'rainfall'], penalty: 'ridge' });
        expect(stored.model_template).toBe('ewars_template');
        expect(stored.additional_continuous_covariates).toEqual(['rainfall', 'mean_temperature']);
        expect(stored.user_option_values).toEqual({ penalty: 'ridge' });
    });
});

describe('stage fills', () => {
    it('fills every stage for every example', () => {
        for (const example of EXAMPLES) {
            const fills = stageFills(example.id);
            for (const stage of STAGES) {
                expect(fills[stage.key].headline).not.toBe('');
                expect(fills[stage.key].detail).not.toBe('');
            }
            expect(fills.package.headline).toBe(example.packageName);
        }
    });

    it('shows the regression choices in the configured model', () => {
        const fills = stageFills('regression', { covariates: ['rainfall'], penalty: 'lasso' });
        expect(fills.configured.headline).toBe('ewars_template:rain_only');
        expect(fills.configured.chips).toEqual(['Rainfall', 'Lasso']);
        expect(fills.configured.detail).toContain('rainfall');
        expect(fills.trained.detail).toContain('rainfall');
    });

    it('configures the baseline automatically and trains it by remembering', () => {
        const fills = stageFills('baseline');
        expect(fills.package.mode).toBe('automatic');
        expect(fills.configured.mode).toBe('automatic');
        expect(fills.trained.detail).toMatch(/history/);
    });

    it('marks the transmission model as done before you got it', () => {
        const fills = stageFills('mechanistic');
        expect(fills.configured.mode).toBe('before');
        expect(fills.trained.mode).toBe('before');
        expect(fills.trained.aside).toMatch(/predict step/);
        expect(fills.forecast.mode).toBe('chap');
    });
});
