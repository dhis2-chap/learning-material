import { useState } from 'react';
import { SurveyAnswers } from '@learning-material/setup-survey/answers';
import { KeyForm, readKey, saveKey } from './ResultsView';

/** The setup survey's answers (forms/setup-survey), with the same results key as the quiz results. */
export const SurveyAnswersView = () => {
    const [key, setKey] = useState(readKey);
    const changeKey = (value: string) => {
        saveKey(value);
        setKey(value);
    };
    if (!key) return <KeyForm onKey={changeKey} />;
    return <SurveyAnswers resultsKey={key} />;
};
