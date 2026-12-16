import { useState, type ComponentType } from 'react';
import { InterestAnswers } from '@learning-material/hackathon-2027/answers';
import { SurveyAnswers } from '@learning-material/setup-survey/answers';
import { KeyForm, readKey, saveKey } from './ResultsView';

/** The answers to a form (material/forms/), with the same results key as the quiz results. */
const withKey = (Answers: ComponentType<{ resultsKey: string }>) => () => {
    const [key, setKey] = useState(readKey);
    const changeKey = (value: string) => {
        saveKey(value);
        setKey(value);
    };
    if (!key) return <KeyForm onKey={changeKey} />;
    return <Answers resultsKey={key} />;
};

/** The setup survey's answers (forms/setup-survey). */
export const SurveyAnswersView = withKey(SurveyAnswers);

/** Who said they are interested in the hackathon (forms/hackathon-2027). */
export const InterestAnswersView = withKey(InterestAnswers);
