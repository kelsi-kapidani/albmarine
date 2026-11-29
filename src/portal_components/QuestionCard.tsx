import { Alert, Card, Flex, Input, Radio, Tag } from 'antd';
import { useState } from 'react';
import { portalBlue, portalBorder, portalFieldWidth, portalResourceUrl } from './PortalPage';

type QuestionContent = {
    description: string;
    imageUrl: string | null;
    questionType: string;
    alternatives: string[] | null;
};

export type DraftAnswer = number | string;

export function QuestionCard({ question, number, total, answer, onAnswer, evaluation }: {
    question: QuestionContent;
    number: number;
    total?: number;
    answer?: DraftAnswer;
    onAnswer?: (value: DraftAnswer) => void;
    evaluation?: { correctAlternativeIndex: number | null; isCorrect: boolean | null; reviewComment: string | null };
}) {
    const image = question.imageUrl ? portalResourceUrl(question.imageUrl) : '';
    const [unavailableImage, setUnavailableImage] = useState('');
    const centeredAnswer = { ...portalFieldWidth(580), marginInline: 'auto' };
    const answered = typeof answer === 'number' || (typeof answer === 'string' && !!answer.trim());
    const verdict = !evaluation ? null
        : !answered ? { label: 'Unanswered', color: 'default' }
            : evaluation.isCorrect === null ? { label: 'Awaiting review', color: 'gold' }
                : evaluation.isCorrect ? { label: 'Correct', color: 'green' } : { label: 'Incorrect', color: 'red' };

    return (
        <Flex vertical gap={16}>
            <Card style={portalBorder}>
                <p style={{ color: portalBlue, fontWeight: 700, margin: '0 0 7px' }}>Question {number}{total ? ' of ' + total : ''}</p>
                <Flex align="start" gap={12}>
                    <h2 style={{ flex: 1, minWidth: 0, color: '#182636', margin: 0, lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                        {question.description}
                    </h2>
                    {verdict && <Tag color={verdict.color} style={{ flexShrink: 0, marginInlineEnd: 0, marginTop: 4 }}>
                        {verdict.label}
                    </Tag>}
                </Flex>
                {image && (unavailableImage === image ? <p style={{ color: '#4e6074', textAlign: 'center' }}>Question illustration unavailable.</p> :
                    <img src={image} alt="Illustration for this question" onError={() => setUnavailableImage(image)}
                        style={{ display: 'block', maxWidth: 'min(100%, 640px)', maxHeight: 'min(46vh, 360px)', width: 'auto', height: 'auto',
                            objectFit: 'contain', borderRadius: 5, margin: '16px auto 0' }} />)}
            </Card>
            {question.questionType === 'alternatives' ? (
                onAnswer ? <Radio.Group aria-label="Answer options" style={{ ...centeredAnswer, display: 'block' }}
                    value={answer} onChange={event => onAnswer(event.target.value)}>
                    <div className="portal-answer-grid">
                        {question.alternatives?.map((choice, index) => (
                            <Radio key={index} value={index} style={{
                                ...portalBorder, boxSizing: 'border-box', height: '100%', padding: '10px 9px', margin: 0, fontSize: 15, overflowWrap: 'anywhere',
                            }}>
                                {choice}
                            </Radio>
                        ))}
                    </div>
                </Radio.Group> : (
                    <div className="portal-answer-grid" style={centeredAnswer}>
                        {question.alternatives?.map((choice, index) => {
                            const chosen = answer === index;
                            const correct = evaluation?.correctAlternativeIndex === index;
                            return <Card key={index} size="small" style={{
                                ...portalBorder, background: correct ? '#edf9f0' : chosen && evaluation?.isCorrect === false ? '#fff1f0' : undefined,
                            }}>
                                <Flex align="center" gap={10} wrap>
                                    <span style={{ overflowWrap: 'anywhere' }}>{choice}</span>
                                    {chosen && <Tag color={evaluation?.isCorrect === false ? 'red' : 'default'}>Chosen answer</Tag>}
                                    {correct && <Tag color="green">Correct answer</Tag>}
                                </Flex>
                            </Card>;
                        })}
                    </div>
                )
            ) : onAnswer ? (
                <Input.TextArea aria-label="Your answer" placeholder="Write your answer" maxLength={10_000} style={centeredAnswer}
                    autoSize={{ minRows: 4, maxRows: 14 }} value={typeof answer === 'string' ? answer : ''}
                    onChange={event => onAnswer(event.target.value)} />
            ) : (
                <Card title="Submitted answer" style={{ ...portalBorder, ...centeredAnswer }}>
                    <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{typeof answer === 'string' ? answer : 'No answer recorded.'}</div>
                </Card>
            )}
            {evaluation?.reviewComment && <Alert showIcon type="info" style={centeredAnswer}
                message="Review comment" description={evaluation.reviewComment} />}
        </Flex>
    );
}
