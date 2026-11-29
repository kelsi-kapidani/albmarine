import { Alert, Button, Card, Flex, Modal, Progress, Spin } from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBeforeUnload, useBlocker, useNavigate, type BlockerFunction } from 'react-router';
import { PortalFacts, PortalPage, PortalViewer, portalBlue, portalBorder, portalError, usePortalId } from '../../portal_components/PortalPage';
import { QuestionCard, type DraftAnswer } from '../../portal_components/QuestionCard';
import {
    useAbandonTestAttemptMutation, useGetAvailableTestQuery, useSaveTestAttemptAnswerMutation, useStartTestAttemptMutation, type TestAttempt,
} from '../../slices/testAPI';
import { useSubmitTestResultMutation, type SubmittedAnswer, type SubmitTestResult } from '../../slices/testResultAPI';

export function collectAttemptAnswers(questions: TestAttempt['questions'], draft: Record<number, DraftAnswer>) {
    const answers: SubmittedAnswer[] = [];
    const missing: number[] = [];

    questions.forEach((question, index) => {
        const answer = draft[question.questionId];
        if (question.questionType === 'alternatives' && typeof answer === 'number' && Number.isInteger(answer) &&
            answer >= 0 && answer < (question.alternatives?.length ?? 0)) {
            answers.push({ questionId: question.questionId, selectedAlternativeIndex: answer });
        } else if (question.questionType === 'openEnded' && typeof answer === 'string' && answer.trim()) {
            answers.push({ questionId: question.questionId, textAnswer: answer.trim() });
        } else {
            missing.push(index + 1);
        }
    });

    return { answers, missing };
}

function hasStatus(error: unknown, status: number) {
    return !!error && typeof error === 'object' && 'status' in error && error.status === status;
}

function TakingTest({ id, viewerId }: { id: number; viewerId: number }) {
    const navigate = useNavigate();
    const info = useGetAvailableTestQuery({ id, viewerId });
    const [start, startState] = useStartTestAttemptMutation();
    const [submit, submitState] = useSubmitTestResultMutation();
    const [saveAnswer] = useSaveTestAttemptAnswerMutation();
    const [abandon, abandonState] = useAbandonTestAttemptMutation();
    const [attempt, setAttempt] = useState<TestAttempt>();
    const [position, setPosition] = useState(0);
    const [draft, setDraft] = useState<Record<number, DraftAnswer>>({});
    const [confirming, setConfirming] = useState(false);
    const [now, setNow] = useState(Date.now);
    const [message, setMessage] = useState('');
    const [draftError, setDraftError] = useState('');
    const [leaveError, setLeaveError] = useState('');

    const actionPending = useRef(false);
    const allowExit = useRef(false);
    const timeoutStarted = useRef(false);
    const clock = useRef<{ server: number; received: number } | undefined>(undefined);
    const pendingAnswers = useRef(new Map<number, DraftAnswer | null>());
    const savingDraft = useRef(false);
    const draftTimer = useRef<number | undefined>(undefined);

    const clockNow = useCallback(() => clock.current ?
        clock.current.server + performance.now() - clock.current.received : Date.now(), []);
    const expiry = attempt ? new Date(attempt.expiresAt).getTime() : undefined;
    const isTimed = !!attempt && attempt.test.timeLimitMinutes !== null;
    const expired = expiry !== undefined && expiry <= now;
    const secondsLeft = expiry === undefined ? 0 : Math.max(0, Math.ceil((expiry - now) / 1000));
    const blockedNavigation = useBlocker(useCallback<BlockerFunction>(({ currentLocation, nextLocation }) =>
        !!attempt && !allowExit.current && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
    [attempt]));

    useBeforeUnload(useCallback(event => {
        if (!attempt || allowExit.current) return;
        event.preventDefault();
        event.returnValue = '';
    }, [attempt]));

    useEffect(() => {
        if (expiry === undefined || expired) return;
        const tick = () => setNow(clockNow());
        const timer = window.setInterval(tick, 300);
        document.addEventListener('visibilitychange', tick);
        window.addEventListener('focus', tick);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', tick);
            window.removeEventListener('focus', tick);
        };
    }, [clockNow, expiry, expired]);

    useEffect(() => () => window.clearTimeout(draftTimer.current), []);

    async function begin() {
        if (actionPending.current || !info.currentData || attempt) return;
        actionPending.current = true;
        setMessage('');
        try {
            const started = await start(id).unwrap();
            if (!started.questions.length) {
                setMessage('This test does not currently have any questions.');
                return;
            }
            const serverTime = Date.parse(started.serverTime ?? '');
            clock.current = { server: Number.isFinite(serverTime) ? serverTime : Date.now(), received: performance.now() };
            setDraft(started.draftAnswers ?? {});
            setNow(clockNow());
            setAttempt(started);
        } catch (error) {
            setMessage(portalError(error, 'The test could not be started. Please try again.'));
        } finally {
            actionPending.current = false;
        }
    }

    const test = info.currentData;
    const question = attempt?.questions[position];
    const answers = useMemo(() => attempt ? collectAttemptAnswers(attempt.questions, draft) : undefined, [attempt, draft]);

    const flushDraft = useCallback(async () => {
        if (!attempt || expiry === undefined || allowExit.current || actionPending.current || savingDraft.current) return;
        savingDraft.current = true;
        try {
            while (pendingAnswers.current.size && !allowExit.current && !actionPending.current && clockNow() < expiry) {
                const next = pendingAnswers.current.entries().next().value;
                if (!next) break;
                const [questionId, answer] = next;
                pendingAnswers.current.delete(questionId);
                try {
                    await saveAnswer({ testId: id, attemptId: attempt.attemptId, questionId, answer }).unwrap();
                    setDraftError('');
                } catch (error) {
                    if (hasStatus(error, 410)) {
                        setNow(Math.max(clockNow(), expiry));
                    } else {
                        if (!pendingAnswers.current.has(questionId)) pendingAnswers.current.set(questionId, answer);
                        setDraftError('Your latest change has not been saved. Retry while the attempt is still open.');
                    }
                    break;
                }
            }
        } finally {
            savingDraft.current = false;
        }
    }, [attempt, clockNow, expiry, id, saveAnswer]);

    function changeAnswer(questionId: number, value: DraftAnswer) {
        if (expiry === undefined || clockNow() >= expiry || actionPending.current) return;
        setDraft(previous => ({ ...previous, [questionId]: value }));
        pendingAnswers.current.set(questionId, typeof value === 'string' ? value.trim() || null : value);
        window.clearTimeout(draftTimer.current);
        if (typeof value === 'number') void flushDraft();
        else draftTimer.current = window.setTimeout(() => void flushDraft(), Math.max(0, Math.min(450, expiry - clockNow() - 600)));
    }

    const finish = useCallback(async (mode: 'manual' | 'timeout') => {
        if (actionPending.current || allowExit.current || !attempt || expiry === undefined || !answers) return;

        let input: SubmitTestResult;
        if (mode === 'manual') {
            if (answers.missing.length) return;
            if (clockNow() >= expiry) {
                setNow(clockNow());
                return;
            }
            input = { attemptId: attempt.attemptId, answers: answers.answers };
        } else {
            if (!isTimed) return;
            timeoutStarted.current = true;
            input = { attemptId: attempt.attemptId, mode: 'timeout' };
        }

        actionPending.current = true;
        setMessage('');
        try {
            const result = await submit(input).unwrap();
            allowExit.current = true;
            navigate('/portal/results/' + result.id, { replace: true });
        } catch (error) {
            if (mode === 'manual' && hasStatus(error, 410)) {
                setConfirming(false);
                setNow(Math.max(clockNow(), expiry));
                if (!isTimed) setMessage('This untimed attempt has expired.');
            } else {
                setMessage(portalError(error, 'The test could not be submitted. Please retry.'));
            }
        } finally {
            actionPending.current = false;
        }
    }, [answers, attempt, clockNow, expiry, isTimed, navigate, submit]);

    useEffect(() => {
        if (isTimed && expired && !timeoutStarted.current && !submitState.isLoading && !abandonState.isLoading) {
            void finish('timeout');
        }
    }, [abandonState.isLoading, expired, finish, isTimed, submitState.isLoading]);

    async function discardAndLeave() {
        if (!attempt || actionPending.current || blockedNavigation.state !== 'blocked') return;
        actionPending.current = true;
        setLeaveError('');
        try {
            await abandon({ testId: id, attemptId: attempt.attemptId }).unwrap();
            allowExit.current = true;
            pendingAnswers.current.clear();
            blockedNavigation.proceed();
        } catch (error) {
            setLeaveError(portalError(error, 'Could not discard this attempt. Please try again.'));
        } finally {
            actionPending.current = false;
        }
    }

    const timerHeader = isTimed && <div className="portal-test-timer" role="timer" aria-live="off" data-urgent={secondsLeft <= 30}>
        <span>Time left</span><strong>{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</strong>
    </div>;

    return (
        <PortalPage title={attempt?.test.name ?? test?.name ?? 'Test details'} titleExtra={timerHeader}
            back="/portal/tests" backLabel="Back to available tests">
            {!attempt ? <>
                {info.isFetching && !test ? <Spin aria-label="Loading test information" /> : test ? (
                    <PortalFacts heading="Before you start" items={[
                        { label: 'Test type', children: test.type },
                        { label: 'Time limit', children: test.timeLimitMinutes === null ? 'Untimed' : test.timeLimitMinutes + ' minutes' },
                        { label: 'Format', children: test.selectionMode === 'random' ? 'Randomized' : test.selectionMode === 'fixed' ? 'Fixed' : '—' },
                        { label: 'Questions', children: test.questionCount ?? '—' },
                        { label: 'Description', children: <span style={{ whiteSpace: 'pre-wrap' }}>{test.description}</span> },
                    ]}>
                        <p style={{ color: '#4e6074' }}>Answer each question, then confirm on the last step to submit.
                            {test.timeLimitMinutes !== null && ' When time runs out, saved answers are submitted. Unanswered questions count as incorrect.'}</p>
                        <Button type="primary" loading={startState.isLoading} disabled={info.isError} onClick={() => void begin()}>Start test</Button>
                        {!!message && <Alert showIcon type="error" message={message} style={{ marginTop: 12 }} />}
                    </PortalFacts>
                ) : <Alert showIcon type="error" message="This test is not available."
                    action={<Button onClick={() => void info.refetch()}>Retry</Button>} />}
            </> : question && answers && (
                <Flex vertical gap={16}>
                    <Card size="small" style={portalBorder}>
                        <strong>{answers.answers.length} of {attempt.questions.length} answered</strong>
                        <Progress percent={Math.round(answers.answers.length / attempt.questions.length * 100)} showInfo={false} strokeColor={portalBlue} />
                    </Card>
                    {expired && (isTimed ?
                        <Alert showIcon type={message ? 'error' : 'info'} message={message || 'Time is up. Submitting your saved answers…'}
                            action={message && <Button size="small" loading={submitState.isLoading} onClick={() => void finish('timeout')}>Retry submission</Button>} /> :
                        <Alert showIcon type="warning" message="This untimed attempt has expired. Return to the test list to start again." />)}
                    {!expired && !!draftError && <Alert showIcon type="warning" message={draftError}
                        action={<Button size="small" onClick={() => void flushDraft()}>Retry save</Button>} />}
                    <QuestionCard key={question.questionId} question={question} number={position + 1} total={attempt.questions.length}
                        answer={draft[question.questionId]} onAnswer={expired || submitState.isLoading || abandonState.isLoading ? undefined :
                            value => changeAnswer(question.questionId, value)} />
                    <Flex align="center" justify="space-between" gap={12} wrap>
                        {position > 0 ? <Button onClick={() => { void flushDraft(); setPosition(position - 1); }}>Previous</Button> : <span />}
                        {position === attempt.questions.length - 1 ? (
                            <Button type="primary" disabled={expired || submitState.isLoading}
                                onClick={() => { setMessage(''); setConfirming(true); }}>Finish test</Button>
                        ) : <Button type="primary" onClick={() => { void flushDraft(); setPosition(position + 1); }}>Next</Button>}
                    </Flex>
                    <Modal centered className="portal-dialog portal-confirmation" title="Submit this attempt?"
                        open={confirming && !expired && blockedNavigation.state !== 'blocked'} okText="Submit test" confirmLoading={submitState.isLoading}
                        maskClosable={false} closable={!submitState.isLoading} keyboard={!submitState.isLoading}
                        cancelButtonProps={{ disabled: submitState.isLoading }} okButtonProps={{ disabled: answers.missing.length > 0 }}
                        onCancel={() => { if (!submitState.isLoading) setConfirming(false); }} onOk={() => void finish('manual')}>
                        <p>Submitting finalizes this attempt and replaces any previous result for this test.</p>
                        {!!answers.missing.length && <Alert type="warning" showIcon
                            message={'Answer every question before submitting. Missing: ' + answers.missing.join(', ') + '.'} />}
                        {!!message && <Alert type="error" showIcon message={message} style={{ marginTop: 10 }} />}
                    </Modal>
                    <Modal centered className="portal-dialog portal-confirmation" title="Leave this test?"
                        open={blockedNavigation.state === 'blocked' && !submitState.isLoading} okText="Discard attempt and leave" cancelText="Keep taking test"
                        confirmLoading={abandonState.isLoading} cancelButtonProps={{ disabled: abandonState.isLoading }}
                        okButtonProps={{ danger: true }} maskClosable={false} closable={!abandonState.isLoading} keyboard={!abandonState.isLoading}
                        onCancel={() => {
                            if (blockedNavigation.state === 'blocked' && !abandonState.isLoading) {
                                setLeaveError('');
                                blockedNavigation.reset();
                            }
                        }} onOk={() => void discardAndLeave()}>
                        <p>Your answers for this attempt will be discarded. Any result from an earlier attempt stays as it is.</p>
                        {!!leaveError && <Alert showIcon type="error" message={leaveError} />}
                    </Modal>
                </Flex>
            )}
        </PortalPage>
    );
}

export function TakeTest() {
    const id = usePortalId();
    if (!id) return <PortalPage title="Test not found" back="/portal/tests" backLabel="Back to available tests" />;
    return <PortalViewer>{viewerId => <TakingTest key={viewerId + ':' + id} id={id} viewerId={viewerId} />}</PortalViewer>;
}
