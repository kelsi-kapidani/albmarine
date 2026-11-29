import { Alert, Button, Card, Flex, Input, Select, Spin } from 'antd';
import { useState, type ReactNode } from 'react';
import { useMatch, useNavigate, useSearchParams } from 'react-router';
import { AdminStatus, formatAdminDate } from '../../portal_components/PortalCollection';
import { PortalFacts, PortalPage, PortalViewer, portalBorder, portalError, portalFieldWidth, usePortalId } from '../../portal_components/PortalPage';
import { QuestionCard } from '../../portal_components/QuestionCard';
import { ScoreCircle } from '../../portal_components/ScoreCircle';
import { useGetTestResultQuery, useReviewTestResultMutation, type TestAnswerReview, type TestResultResponse } from '../../slices/testResultAPI';

export function ResultFacts({ result, extra }: { result: TestResultResponse; extra?: ReactNode }) {
    return (
        <PortalFacts heading="Result overview" extra={extra}
            lead={<ScoreCircle score={result.score} size={100} />}
            items={[
                { label: 'Test', children: result.test.name },
                { label: 'Student', children: result.userName ?? 'Name unavailable' },
                { label: 'Status', children: <AdminStatus>{result.status === 'final' ? 'Final' : 'Pending review'}</AdminStatus> },
                { label: 'Submitted', children: formatAdminDate(result.submittedAt) },
                { label: 'Finalized', children: formatAdminDate(result.finalizedAt) },
                { label: 'Type', children: result.test.type },
                { label: 'Time limit', children: result.test.timeLimitMinutes === null ? 'Untimed' : result.test.timeLimitMinutes + ' minutes' },
            ]} />
    );
}

function ReviewQuestions({ result, canReview }: { result: TestResultResponse; canReview: boolean }) {
    const navigate = useNavigate();
    const questions = result.answers ?? [];
    const manual = questions.filter(answer => answer.question.questionType === 'openEnded' && !!answer.submittedAnswer.textAnswer);
    const [position, setPosition] = useState(0);
    const [draft, setDraft] = useState<Record<number, TestAnswerReview>>({});
    const [saveReview, saveState] = useReviewTestResultMutation();
    const answer = questions[position];

    function currentReview(questionId: number) {
        const existing = questions.find(question => question.questionId === questionId)?.evaluation;
        return draft[questionId] ?? {
            questionId, isCorrect: existing?.isCorrect ?? null, reviewComment: existing?.reviewComment ?? null,
        };
    }

    if (!answer) return <Alert showIcon type="info" message="Answer details are not available while this result is pending review." />;
    const review = currentReview(answer.questionId);

    async function save() {
        if (!canReview || !manual.length || saveState.isLoading) return;
        try {
            await saveReview({ id: result.id, reviews: manual.map(item => currentReview(item.questionId)) }).unwrap();
            navigate('/portal/admin/results/' + result.id, { replace: true });
        } catch {
            // Keep the draft available for retry.
        }
    }

    return (
        <Flex vertical gap={16}>
            <QuestionCard question={answer.question} number={position + 1} total={questions.length}
                answer={answer.submittedAnswer.selectedAlternativeIndex ?? answer.submittedAnswer.textAnswer ?? undefined}
                evaluation={answer.evaluation} />
            {canReview && answer.question.questionType === 'openEnded' && !!answer.submittedAnswer.textAnswer && (
                <Card title="Review this answer" style={{ ...portalBorder, ...portalFieldWidth(620), alignSelf: 'center' }}
                    styles={{ header: { textAlign: 'center' } }}>
                    <Flex vertical align="center" gap={10}>
                        <Select aria-label="Grade answer" style={portalFieldWidth(220)}
                            value={review.isCorrect === null ? 'pending' : review.isCorrect ? 'correct' : 'incorrect'}
                            options={[{ label: 'Pending', value: 'pending' }, { label: 'Correct', value: 'correct' }, { label: 'Incorrect', value: 'incorrect' }]}
                            onChange={grade => setDraft(previous => ({ ...previous, [answer.questionId]: {
                                ...review, isCorrect: grade === 'pending' ? null : grade === 'correct',
                            } }))} />
                        <Input.TextArea aria-label="Review comment" placeholder="Review comment (optional)" maxLength={5000} style={portalFieldWidth(500)}
                            value={review.reviewComment ?? ''} onChange={event => setDraft(previous => ({ ...previous, [answer.questionId]: {
                                ...review, reviewComment: event.target.value.trim() ? event.target.value : null,
                            } }))} />
                    </Flex>
                </Card>
            )}
            {saveState.isError && <Alert showIcon type="error" message={portalError(saveState.error, 'The review could not be saved. Your edits are still here.')} />}
            <Flex justify="space-between" gap={10} wrap>
                {position > 0 ? <Button onClick={() => setPosition(position - 1)}>Previous</Button> : <span />}
                <Flex gap={8} wrap>
                    {position < questions.length - 1 && <Button onClick={() => setPosition(position + 1)}>Next</Button>}
                    {canReview && !!manual.length && <Button type="primary" loading={saveState.isLoading} onClick={() => void save()}>Save review</Button>}
                </Flex>
            </Flex>
        </Flex>
    );
}

function ReviewContent({ id, viewerId, admin, full }: { id: number; viewerId: number; admin: boolean; full: boolean }) {
    const navigate = useNavigate();
    const { currentData, error, isError, isFetching } = useGetTestResultQuery({ id, viewerId });
    const result = currentData && (admin || currentData.userId === viewerId) ? currentData : undefined;
    const hasAnswers = !!result?.answers?.length;
    const overviewPath = (admin ? '/portal/admin/results/' : '/portal/results/') + id;

    return (
        <PortalPage title={result ? result.test.name + (full ? ' · Full result' : '') : 'Test result'}
            back={full ? overviewPath : admin ? '/portal/admin/results' : '/portal/results'}
            backLabel={full ? 'Back to result overview' : admin ? 'Back to results' : 'Back to your results'}>
            {result && !isError ? <Flex vertical gap={18}>
                <ResultFacts result={result} extra={!full && hasAnswers ? <Button type="primary" size="small"
                    onClick={() => void navigate(overviewPath + '?view=full')}>View full result</Button> : undefined} />
                {full && hasAnswers && <ReviewQuestions key={result.id} result={result} canReview={admin && !result.deletedAt} />}
                {!hasAnswers && <Alert type="info" showIcon message={result.status === 'pending' ?
                    'The full result will be available after your answers are graded.' : 'No saved answers are available for this result.'} />}
            </Flex> : isFetching ? <Spin aria-label="Loading test result" /> :
                <Alert type="warning" showIcon message={portalError(error, 'This result is not available to your account.')} />}
        </PortalPage>
    );
}

export function ReviewResult({ admin = false, full = false }: { admin?: boolean; full?: boolean }) {
    const adminRoute = useMatch('/portal/admin/results/:id/*') !== null;
    const oldStudentReview = useMatch('/portal/results/:id/review') !== null;
    const [search] = useSearchParams();
    const id = usePortalId();
    const adminView = admin || adminRoute;
    const fullView = adminView || full || oldStudentReview || search.get('view') === 'full';
    if (!id) return <PortalPage title="Result not found" />;
    return <PortalViewer admin={adminView}>{viewerId => <ReviewContent key={viewerId + ':' + id} id={id}
        viewerId={viewerId} admin={adminView} full={fullView} />}</PortalViewer>;
}
