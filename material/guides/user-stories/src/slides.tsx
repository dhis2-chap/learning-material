import { Card, Cards, Heading, i18n, N_, rich, TitleSlide, type Presentation } from '@learning-material/deck';
import { Fragment } from 'react';
import { ProposeStory } from './ProposeStory';
import { StatusBadge, StoryBrowser } from './StoryBrowser';
import { REPO_URL } from './stories';

const TITLE = N_('User stories');
const LABEL = N_('Guide');
const PARTS = [N_('How a story is written'), N_('The stories'), N_('Propose a story')];

const LIFECYCLE = [
    { status: 'proposed', text: N_('Someone suggests a story, in a pull request or an issue, and says who asked for it and why.') },
    { status: 'planned', text: N_('Accepted at the team meeting, but not true yet. It becomes current when the work is done.') },
    { status: 'current', text: N_('Should work today, and docs-review checks it against the docs. An accepted story that already works comes straight here.') },
];

export const presentation: Presentation = {
    slug: 'user-stories',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow={i18n.t(LABEL)}
                    title={i18n.t('User stories for Chap and the climate data tools')}
                    lede={i18n.t(
                        'Who uses the Chap modeling platform and the climate data tools, and what each of them needs to be able to do. The stories are read from GitHub when you open the page, so you see the latest version.',
                    )}
                    parts={PARTS.map(part => i18n.t(part))}
                />
            ),
        },
        {
            title: N_('What a story says'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('What a story says')}
                        lede={i18n.t('Each story is one reader with one goal. The team keeps them in one repository, apart from the code, so a story can span several products.')}
                    />
                    <Cards columns={2}>
                        <Card title={i18n.t('Reader')}>
                            <p>{i18n.t('Who it is, in a few words, such as a newcomer model developer or a data manager. The team has not yet agreed one set of reader names.')}</p>
                        </Card>
                        <Card title={i18n.t('Goal')}>
                            <p>{i18n.t('What they need to be able to do, in one sentence. A story with two goals is split into two stories.')}</p>
                        </Card>
                        <Card title={i18n.t('Starts at')}>
                            <p>
                                {i18n.t(
                                    'The pages where the reader starts, in order. Tools walk through the docs from there as that reader. Not always known yet for planned and proposed stories.',
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('Done when')}>
                            <p>{i18n.t('Outcomes someone can check once the reader has got there, such as “the import runs again the next night without manual steps”.')}</p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('From proposed to current'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('From proposed to current')}
                        lede={i18n.t('A story is never closed. Once it works, it stays and should keep working.')}
                    />
                    <div className="flow">
                        {LIFECYCLE.map((step, index) => (
                            <Fragment key={step.status}>
                                {index > 0 && <span className="flow-arrow" aria-hidden="true">→</span>}
                                <div className="flow-step">
                                    <p><StatusBadge status={step.status} /></p>
                                    <p>{i18n.t(step.text)}</p>
                                </div>
                            </Fragment>
                        ))}
                    </div>
                    <p className="note">{i18n.t('A proposal the team drops is closed with a reason. If it was already in a file as proposed, it is deleted.')}</p>
                </>
            ),
        },
        {
            title: N_('All stories'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('All stories')} lede={i18n.t('Filter by domain and status, or search.')} />
                    <StoryBrowser />
                </>
            ),
        },
        {
            title: N_('Propose a story'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('Propose a story')}
                        lede={i18n.t('Anyone can propose a story. Fill in what you know; the team adds the rest.')}
                    />
                    <ProposeStory />
                </>
            ),
        },
        {
            title: N_('Where the stories live'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('Where the stories live')} />
                    <ul className="takeaways">
                        <li>
                            {rich(
                                i18n.t(
                                    'The stories are YAML files in <link>dhis2-chap/user-stories</link>, one per domain. Each team owns its file. Its README explains the format and how a proposal becomes a story.',
                                ),
                                { link: <a href={REPO_URL} target="_blank" rel="noreferrer" /> },
                            )}
                        </li>
                        <li>{i18n.t('When a story links to Jira, the background and discussion are there.')}</li>
                    </ul>
                </>
            ),
        },
    ],
};
