export type PullRequest = {
	number: number;
	state: 'OPEN' | 'CLOSED' | 'MERGED';
	body: string;
	mergedAt: string | null;
	isLanded: boolean;
	isCleanedUp: boolean;
};

export type Issue = {
	number: number;
	body: string;
	reopenedAt: string | null;
	openSubIssueCount: number;
};

export type IssueProgress = {
	body: string;
	finishedPullRequestNumbers: number[];
	reasonsToStayOpen: string[];
};

const SENTENCE_START = String.raw`(?:^|[.!?]\s+)`;
const FIXED_ISSUE = new RegExp(
	String.raw`${SENTENCE_START}(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):? #(\d+)\b`,
	'gim'
);
const PARENT_ISSUE = new RegExp(String.raw`${SENTENCE_START}(?:part of|for|plan:) #(\d+)\b`, 'gim');
const STEP = /^\d+[.)] /gm;
const PULL_REQUEST_STEP = /^(\d+[.)] )(?:\[([ xX])\] )?#(\d+)\b/gm;
const UNTICKED_ITEM = /^\s*(?:[-*+]|\d+[.)]) \[ \] /gm;

function issueNumbersIn(body: string, link: RegExp) {
	return [...body.matchAll(link)].map(([, issueNumber]) => Number(issueNumber));
}

function isFinished({ state, isLanded, isCleanedUp }: PullRequest) {
	return state === 'MERGED' && isLanded && isCleanedUp;
}

function unfinishedReason({ number, state, isLanded }: PullRequest) {
	if (state === 'OPEN') return `#${number} is open`;
	if (!isLanded) return `#${number} has not reached main or a feature branch`;
	return `the branch of #${number} is not cleaned up`;
}

function tickFinishedSteps(body: string, finishedNumbers: Set<number>) {
	return body.replace(PULL_REQUEST_STEP, (_, marker, tick = ' ', pullRequestNumber) => {
		const newTick = finishedNumbers.has(Number(pullRequestNumber)) ? 'x' : tick;
		return `${marker}[${newTick}] #${pullRequestNumber}`;
	});
}

function everyStepIsAPullRequest(body: string) {
	const steps = body.match(STEP) ?? [];
	const pullRequestSteps = body.match(PULL_REQUEST_STEP) ?? [];
	return steps.length > 0 && steps.length === pullRequestSteps.length;
}

export function issueProgress(
	issue: Issue,
	pullRequests: PullRequest[]
): IssueProgress | undefined {
	const stepNumbers = new Set(
		[...issue.body.matchAll(PULL_REQUEST_STEP)].map(([, , , number]) => Number(number))
	);
	const fixes = ({ body }: PullRequest) => issueNumbersIn(body, FIXED_ISSUE).includes(issue.number);
	const isPartOfIssue = ({ body }: PullRequest) =>
		issueNumbersIn(body, PARENT_ISSUE).includes(issue.number);

	const related = pullRequests.filter(
		(pullRequest) =>
			pullRequest.state !== 'CLOSED' &&
			(stepNumbers.has(pullRequest.number) || fixes(pullRequest) || isPartOfIssue(pullRequest))
	);
	const finished = related.filter(isFinished);
	if (finished.length === 0) return undefined;

	const finishedNumbers = finished.map(({ number }) => number).sort((a, b) => a - b);
	const body = tickFinishedSteps(issue.body, new Set(finishedNumbers));

	const reasonsToStayOpen = related
		.filter((pullRequest) => !isFinished(pullRequest))
		.map(unfinishedReason);
	const untickedCount = body.match(UNTICKED_ITEM)?.length ?? 0;
	if (untickedCount > 0) reasonsToStayOpen.push(`unticked items: ${untickedCount}`);
	if (issue.openSubIssueCount > 0)
		reasonsToStayOpen.push(`open sub-issues: ${issue.openSubIssueCount}`);
	if (!finished.some(fixes) && !everyStepIsAPullRequest(body))
		reasonsToStayOpen.push('no pull request says it fixes this, and not every step names one');
	const { reopenedAt } = issue;
	if (reopenedAt && finished.every(({ mergedAt }) => mergedAt! < reopenedAt))
		reasonsToStayOpen.push('reopened after the last merge');

	return { body, finishedPullRequestNumbers: finishedNumbers, reasonsToStayOpen };
}
