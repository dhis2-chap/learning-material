import { Card, Cards, Heading, TitleSlide, type Presentation } from '@learning-material/deck';
import { Fragment } from 'react';
import { ProposeStory } from './ProposeStory';
import { StatusBadge, StoryBrowser } from './StoryBrowser';
import { REPO_URL } from './stories';

const TITLE = 'User stories';
const LABEL = 'Guide';
const PARTS = ['How a story is written', 'The stories', 'Propose a story'];

const LIFECYCLE = [
    { status: 'proposed', text: 'Someone suggests a story, in a pull request or an issue, and says who asked for it and why.' },
    { status: 'planned', text: 'Accepted at the team meeting, but not true yet. It becomes current when the work is done.' },
    { status: 'current', text: 'Should work today, and docs-review checks it against the docs. An accepted story that already works comes straight here.' },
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
                    eyebrow={LABEL}
                    title="User stories for Chap and the climate data tools"
                    lede="Who uses the Chap modeling platform and the climate data tools, and what each of them needs to be able to do. The stories are read from GitHub when you open the page, so you see the latest version."
                    parts={PARTS}
                />
            ),
        },
        {
            title: 'What a story says',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="What a story says"
                        lede="Each story is one reader with one goal. The team keeps them in one repository, apart from the code, so a story can span several products."
                    />
                    <Cards columns={2}>
                        <Card title="Reader">
                            <p>Who it is, in a few words, such as a newcomer model developer or a data manager. The team has not yet agreed one set of reader names.</p>
                        </Card>
                        <Card title="Goal">
                            <p>What they need to be able to do, in one sentence. A story with two goals is split into two stories.</p>
                        </Card>
                        <Card title="Starts at">
                            <p>The pages where the reader starts, in order. Tools walk through the docs from there as that reader. Not always known yet for planned and proposed stories.</p>
                        </Card>
                        <Card title="Done when">
                            <p>Outcomes someone can check once the reader has got there, such as “the import runs again the next night without manual steps”.</p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: 'From proposed to current',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="From proposed to current"
                        lede="A story is never closed. Once it works, it stays and should keep working."
                    />
                    <div className="flow">
                        {LIFECYCLE.map((step, index) => (
                            <Fragment key={step.status}>
                                {index > 0 && <span className="flow-arrow" aria-hidden="true">→</span>}
                                <div className="flow-step">
                                    <p><StatusBadge status={step.status} /></p>
                                    <p>{step.text}</p>
                                </div>
                            </Fragment>
                        ))}
                    </div>
                    <p className="note">A proposal the team drops is closed with a reason. If it was already in a file as proposed, it is deleted.</p>
                </>
            ),
        },
        {
            title: 'All stories',
            part: 1,
            content: () => (
                <>
                    <Heading title="All stories" lede="Filter by domain and status, or search." />
                    <StoryBrowser />
                </>
            ),
        },
        {
            title: 'Propose a story',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="Propose a story"
                        lede="Anyone can propose a story. Fill in what you know; the team adds the rest."
                    />
                    <ProposeStory />
                </>
            ),
        },
        {
            title: 'Where the stories live',
            part: 2,
            content: () => (
                <>
                    <Heading title="Where the stories live" />
                    <ul className="takeaways">
                        <li>
                            The stories are YAML files in <a href={REPO_URL} target="_blank" rel="noreferrer">dhis2-chap/user-stories</a>, one
                            per domain. Each team owns its file. Its README explains the format and how a proposal becomes a story.
                        </li>
                        <li>When a story links to Jira, the background and discussion are there.</li>
                    </ul>
                </>
            ),
        },
    ],
};
