import { skipToken } from '@reduxjs/toolkit/query';
import { Alert, Button, Card, Checkbox, Flex, Form, Input, InputNumber, Modal, Select, Spin, Steps } from 'antd';
import { useState } from 'react';
import { useCreateTestMutation, useGetTestQuestionsQuery, useUpdateTestMutation, type TestInput, type TestResponse } from '../slices/testAPI';
import type { QuestionResponse } from '../slices/questionAPI';
import { PortalFacts, PortalTheme, PortalViewer, portalBorder, portalError } from './PortalPage';
import { QuestionBank, SelectedQuestions } from './QuestionBank';

type TestSetup = Omit<TestInput, 'questionIds'>;

export function TestSummary({ test }: { test: TestSetup }) {
    return <PortalFacts heading="Test information" items={[
        { label: 'Name', children: test.name },
        { label: 'Type', children: test.type },
        { label: 'Status', children: test.status },
        { label: 'Time limit', children: test.timeLimitMinutes === null ? 'Untimed' : test.timeLimitMinutes + ' minutes' },
        { label: 'Question mode', children: test.selectionMode === 'fixed' ? 'Fixed set' : 'Random pool' },
        ...(test.selectionMode === 'random' ? [{ label: 'Questions per attempt', children: test.questionsToSelect ?? '—' }] : []),
        { label: 'Description', children: <span style={{ whiteSpace: 'pre-wrap' }}>{test.description}</span> },
    ]} />;
}

function TestWizard({ initial, questions, unavailable, close, embedded }: {
    initial?: TestResponse; questions: QuestionResponse[]; unavailable: number[]; close: () => void; embedded: boolean;
}) {
    const [stage, setStage] = useState(0);
    const [setup, setSetup] = useState<TestSetup>({
        name: initial?.name ?? '', description: initial?.description ?? '', type: initial?.type ?? '',
        status: initial?.status ?? 'active', selectionMode: initial?.selectionMode ?? 'fixed',
        timeLimitMinutes: initial?.timeLimitMinutes ?? null, questionsToSelect: initial?.questionsToSelect ?? null,
    });
    const [selected, setSelected] = useState(questions);
    const [allowUnavailableRemoval, setAllowUnavailableRemoval] = useState(unavailable.length === 0);
    const [notice, setNotice] = useState('');
    const [form] = Form.useForm<TestSetup>();
    const mode = Form.useWatch('selectionMode', form) ?? setup.selectionMode;
    const [create, createState] = useCreateTestMutation();
    const [update, updateState] = useUpdateTestMutation();
    const busy = createState.isLoading || updateState.isLoading;

    const selectedIds = new Set(selected.map(question => question.id));
    const title = initial ? 'Edit test' : 'Create test';

    function choose(question: QuestionResponse) {
        if (selectedIds.has(question.id)) return;
        if (selected.length >= 500) {
            setNotice('A test can have at most 500 questions.');
            return;
        }
        setNotice('');
        setSelected(previous => previous.some(old => old.id === question.id) ? previous : [...previous, question]);
    }

    async function readSetup() {
        const values = await form.validateFields();
        return { ...values, name: values.name.trim(), description: values.description.trim(), type: values.type.trim(),
            timeLimitMinutes: values.timeLimitMinutes ?? null,
            questionsToSelect: values.selectionMode === 'fixed' ? null : values.questionsToSelect ?? null };
    }

    async function next() {
        setNotice('');
        if (stage === 0) {
            try {
                setSetup(await readSetup());
            } catch {
                return;
            }
        }
        if (stage === 1) {
            if (!allowUnavailableRemoval) {
                setNotice('Confirm that the unavailable questions can be removed before proceeding.');
                return;
            }
            if (setup.status === 'active' && !selected.length) {
                setNotice('Select at least one question or change the test status to Incomplete.');
                return;
            }
            if (setup.status === 'active' && setup.selectionMode === 'random' &&
                (setup.questionsToSelect === null || setup.questionsToSelect > selected.length)) {
                setNotice('A random test needs a question count that does not exceed the selected pool.');
                return;
            }
        }
        setStage(stage + 1);
    }

    async function save() {
        if (busy || stage !== 2) return;
        const body: TestInput = { ...setup, questionIds: selected.map(question => question.id) };
        try {
            if (initial) await update({ id: initial.id, body }).unwrap();
            else await create(body).unwrap();
            close();
        } catch (error) {
            setNotice(portalError(error, 'The test could not be saved. Check the settings and try again.'));
        }
    }

    async function saveDraft() {
        if (busy || initial || stage > 1) return;
        setNotice('');
        let details: TestSetup;
        try {
            details = stage === 0 ? await readSetup() : setup;
        } catch {
            return;
        }
        try {
            await create({ ...details, status: 'incomplete', questionIds: selected.map(question => question.id) }).unwrap();
            close();
        } catch (error) {
            setNotice(portalError(error, 'The draft could not be saved.'));
        }
    }

    const content = <Flex vertical gap={16}>
        <Steps className="portal-wizard-steps" current={stage} size="small" direction="horizontal" labelPlacement="vertical" responsive={false}
            items={[{ title: 'Details' }, { title: 'Questions' }, { title: 'Confirm' }]} />
        {stage === 0 && <Form className="portal-editor-form" form={form} layout="vertical" initialValues={setup}>
            <Form.Item name="name" label="Test name" rules={[{ required: true, whitespace: true }]}><Input maxLength={150} /></Form.Item>
            <Form.Item name="type" label="Test type" rules={[{ required: true, whitespace: true }]}><Input maxLength={64} /></Form.Item>
            <Form.Item className="portal-editor-wide" name="description" label="Description" rules={[{ required: true, whitespace: true }]}>
                <Input.TextArea rows={3} maxLength={5000} />
            </Form.Item>
            <Form.Item name="timeLimitMinutes" label="Time in minutes (optional)">
                <InputNumber min={1} max={65_535} precision={0} />
            </Form.Item>
            <Form.Item name="selectionMode" label="Question mode">
                <Select options={[{ label: 'Fixed set', value: 'fixed' }, { label: 'Random pool', value: 'random' }]} />
            </Form.Item>
            <Form.Item name="status" label="Status">
                <Select options={[{ label: 'Active (available to students)', value: 'active' },
                    { label: 'Incomplete', value: 'incomplete' }, { label: 'Archived', value: 'archived' }]} />
            </Form.Item>
            {mode === 'random' && <Form.Item name="questionsToSelect" label="Questions per attempt">
                <InputNumber min={1} max={500} precision={0} />
            </Form.Item>}
        </Form>}
        {stage === 1 && <>
            <Card className="portal-wizard-selected" title={'Selected questions (' + selected.length + ')'} style={portalBorder}>
                <SelectedQuestions questions={selected} onRemove={id => setSelected(previous => previous.filter(question => question.id !== id))} />
            </Card>
            {!!unavailable.length && <Alert type="warning" showIcon
                message={unavailable.length + ' question(s) are no longer available.'}
                description={<Checkbox checked={allowUnavailableRemoval} onChange={event => setAllowUnavailableRemoval(event.target.checked)}>
                    Remove unavailable questions when saving
                </Checkbox>} />}
            <QuestionBank selectedIds={selectedIds} onSelect={choose} />
        </>}
        {stage === 2 && <>
            <TestSummary test={setup} />
            <Card title={'Confirm ' + selected.length + ' selected questions'} style={portalBorder}><SelectedQuestions questions={selected} /></Card>
        </>}
        {!!notice && <Alert type="warning" showIcon message={notice} />}
    </Flex>;

    const actions = <Flex justify={embedded ? 'space-between' : 'center'} gap={10} wrap>
        <Button disabled={busy} onClick={() => {
            setNotice('');
            if (stage > 0) setStage(stage - 1);
            else close();
        }}>{stage ? 'Previous' : 'Cancel'}</Button>
        <Flex gap={8} wrap justify="center">
            {!initial && stage < 2 && <Button loading={busy} onClick={() => void saveDraft()}>Save incomplete draft</Button>}
            {stage < 2 ? <Button type="primary" disabled={busy} onClick={() => void next()}>Next</Button> :
                <Button type="primary" loading={busy} onClick={() => void save()}>{initial ? 'Save changes' : 'Create test'}</Button>}
        </Flex>
    </Flex>;

    if (embedded) return <Flex vertical gap={18}>{content}{actions}</Flex>;

    return <Modal open centered className="portal-dialog" width={1000} title={title} onCancel={() => { if (!busy) close(); }} closable={!busy}
        maskClosable={false} keyboard={!busy} footer={actions}>
        <div className="portal-scroll-surface" role="region" aria-label="Test editor fields" tabIndex={0}
            style={{ maxHeight: 'min(68dvh, calc(100dvh - 156px))', overflowY: 'auto', padding: '4px 4px 2px' }}>
            {content}
        </div>
    </Modal>;
}

function LoadTestEditor({ test, viewerId, close, embedded }: { test?: TestResponse; viewerId: number; close: () => void; embedded: boolean }) {
    const list = useGetTestQuestionsQuery(test ? { id: test.id, viewerId } : skipToken);
    if (test && !list.currentData) {
        const loading = list.isFetching ? <Spin aria-label="Loading selected questions" /> :
            <Alert showIcon type="error" message="The selected questions could not be loaded." />;
        return embedded ? loading : <Modal open centered className="portal-dialog" title="Edit test" footer={null} onCancel={close}>{loading}</Modal>;
    }
    return <TestWizard key={test?.id ?? 'new'} initial={test} questions={list.currentData?.questions ?? []}
        unavailable={list.currentData?.unavailableQuestionIds ?? []} close={close} embedded={embedded} />;
}

export function TestEditor({ test, close, embedded = false }: { test?: TestResponse; close: () => void; embedded?: boolean }) {
    return <PortalTheme><PortalViewer admin>{viewerId =>
        <LoadTestEditor test={test} viewerId={viewerId} close={close} embedded={embedded} />}
    </PortalViewer></PortalTheme>;
}
