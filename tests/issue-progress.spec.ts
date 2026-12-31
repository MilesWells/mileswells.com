import { issueProgress, type Issue, type PullRequest } from '../scripts/tidy/issue-progress.ts';
import { expect, test } from './fixtures.ts';

test.skip(({ viewport }) => viewport!.width < 640, 'no browser, so one project is enough');

const ISSUE_NUMBER = 5;

function issue(changes: Partial<Issue> = {}): Issue {
	return { number: ISSUE_NUMBER, body: '', reopenedAt: null, openSubIssueCount: 0, ...changes };
}

function pullRequest(number: number, changes: Partial<PullRequest> = {}): PullRequest {
	return {
		number,
		state: 'MERGED',
		body: `Part of #${ISSUE_NUMBER}.`,
		mergedAt: '2026-01-02T00:00:00Z',
		isLanded: true,
		isCleanedUp: true,
		...changes
	};
}

const PLAN = 'Bottom first:\n\n1. #10. Sort.\n2. [ ] #11 fixes the shelf (#3).\n';
const TICKED_PLAN = 'Bottom first:\n\n1. [x] #10. Sort.\n2. [x] #11 fixes the shelf (#3).\n';
const FIX = pullRequest(10, { body: `Why.\n\nFixes #${ISSUE_NUMBER}.` });

test('finishes and ticks a plan when each step is merged', () => {
	expect(issueProgress(issue({ body: PLAN }), [pullRequest(11), pullRequest(10)])).toEqual({
		body: TICKED_PLAN,
		finishedPullRequestNumbers: [10, 11],
		reasonsToStayOpen: []
	});
});

test('finishes an issue that a merged pull request fixes', () => {
	const steps = '1. Open Prog.\n2. Flip four records.';
	expect(issueProgress(issue({ body: steps }), [FIX])).toEqual({
		body: steps,
		finishedPullRequestNumbers: [10],
		reasonsToStayOpen: []
	});
});

test('ticks only the merged steps of a plan in progress', () => {
	const progress = issueProgress(issue({ body: PLAN }), [
		pullRequest(10),
		pullRequest(11, { state: 'OPEN', mergedAt: null, isLanded: false })
	]);
	expect(progress?.body).toBe(TICKED_PLAN.replace('[x] #11', '[ ] #11'));
	expect(progress?.reasonsToStayOpen).toContain('#11 is open');
});

for (const { why, body = '', changes = {}, pullRequests = [FIX] } of [
	{ why: 'a pull request is only part of it', pullRequests: [pullRequest(10)] },
	{
		why: 'a step has no pull request yet',
		body: '1. #10. Sort.\n2. Shuffle.',
		pullRequests: [pullRequest(10)]
	},
	{
		why: 'a step was closed without a merge',
		body: PLAN,
		pullRequests: [pullRequest(10), pullRequest(11, { state: 'CLOSED' })]
	},
	{ why: 'an item is unticked', body: '- [ ] Measure it on a phone' },
	{ why: 'a sub-issue is open', changes: { openSubIssueCount: 1 } },
	{ why: 'it was reopened after the fix', changes: { reopenedAt: '2026-01-03T00:00:00Z' } },
	{
		why: 'another fix is open',
		pullRequests: [FIX, { ...FIX, number: 11, state: 'OPEN' as const }]
	},
	{
		why: 'part of the work has not landed',
		pullRequests: [FIX, pullRequest(11, { isLanded: false })]
	},
	{
		why: 'a branch is not cleaned up',
		pullRequests: [FIX, pullRequest(11, { isCleanedUp: false })]
	}
]) {
	test(`keeps an issue open when ${why}`, () => {
		const progress = issueProgress(issue({ body, ...changes }), pullRequests);
		expect(progress?.reasonsToStayOpen).toHaveLength(1);
	});
}

test('leaves an issue alone when a pull request only mentions it', () => {
	const mentions = `This does not fix #${ISSUE_NUMBER}. It replaces the test from #${ISSUE_NUMBER}.`;
	expect(issueProgress(issue(), [pullRequest(10, { body: mentions })])).toBeUndefined();
});
